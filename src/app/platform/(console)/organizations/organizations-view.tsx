"use client";

import * as React from "react";
import {
  Building2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  UsersIcon,
} from "lucide-react";
import { errorMessage, type PaginationOutput } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { organizationApi, type OrganizationOutput } from "@/lib/organization-api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OrganizationFormDialog } from "./organization-form-dialog";
import { StaffDialog } from "./staff-dialog";

const PAGE_SIZE = 10;

// One state value per list: every list shows loading, empty and error states.
type ListState =
  | { kind: "loading" }
  | { kind: "ok"; items: OrganizationOutput[]; pagination: PaginationOutput }
  | { kind: "error"; message: string };

export function OrganizationsView() {
  const { can } = useAuth();
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);
  const [state, setState] = React.useState<ListState>({ kind: "loading" });

  const [editing, setEditing] = React.useState<OrganizationOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [staffOf, setStaffOf] = React.useState<OrganizationOutput | null>(null);
  const [staffOpen, setStaffOpen] = React.useState(false);

  // A new search starts from page 1.
  React.useEffect(() => setPage(1), [debouncedSearch]);

  // Abort the previous request so a slow old response can't overwrite a newer one.
  const abortRef = React.useRef<AbortController | null>(null);
  const fetchList = React.useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setState((prev) => (prev.kind === "ok" ? prev : { kind: "loading" }));
    try {
      const out = await organizationApi.list(
        { page, page_size: PAGE_SIZE, search: debouncedSearch },
        ctrl.signal,
      );
      if (ctrl.signal.aborted) return;
      setState({ kind: "ok", items: out.items, pagination: out.pagination });
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat organisasi.") });
    }
  }, [page, debouncedSearch]);

  React.useEffect(() => {
    void fetchList();
    return () => abortRef.current?.abort();
  }, [fetchList]);

  function openForm(org: OrganizationOutput | null) {
    setEditing(org);
    setFormOpen(true);
  }

  function openStaff(org: OrganizationOutput) {
    setStaffOf(org);
    setStaffOpen(true);
  }

  const pagination = state.kind === "ok" ? state.pagination : null;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Organisasi</h1>
        <p className="text-sm text-muted-foreground">
          Merchant yang memakai KasirBijak, domainnya, dan penggunanya.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Daftar organisasi</CardTitle>
            <CardDescription>
              {pagination ? `${pagination.total_items} organisasi` : "Cari nama, kode, atau domain"}
            </CardDescription>
          </div>
          {can("organization.create") ? (
            <Button onClick={() => openForm(null)}>
              <PlusIcon aria-hidden />
              Tambah organisasi
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-sm">
            <Input
              startAdornment={<SearchIcon aria-hidden />}
              placeholder="Cari nama, kode, atau domain…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari organisasi"
            />
          </div>

          <OrganizationsTable
            state={state}
            canEdit={can("organization.update")}
            canStaff={can("organization_user.read", "organization_user.create")}
            onEdit={openForm}
            onStaff={openStaff}
          />

          {pagination && pagination.total_pages > 1 ? (
            <div className="flex items-center justify-between gap-4 pt-2">
              <p className="text-sm text-muted-foreground">
                Halaman {pagination.page} dari {pagination.total_pages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={pagination.page <= 1}
                >
                  <ChevronLeftIcon aria-hidden />
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={pagination.page >= pagination.total_pages}
                >
                  Berikutnya
                  <ChevronRightIcon aria-hidden />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <OrganizationFormDialog
        organization={editing}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={() => void fetchList()}
      />
      <StaffDialog
        organization={staffOf}
        open={staffOpen}
        onOpenChange={(o) => {
          setStaffOpen(o);
          if (!o) void fetchList(); // the user count may have changed
        }}
      />
    </div>
  );
}

interface OrganizationsTableProps {
  state: ListState;
  canEdit: boolean;
  canStaff: boolean;
  onEdit: (org: OrganizationOutput) => void;
  onStaff: (org: OrganizationOutput) => void;
}

function OrganizationsTable({
  state,
  canEdit,
  canStaff,
  onEdit,
  onStaff,
}: OrganizationsTableProps) {
  if (state.kind === "loading") {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div
        role="alert"
        className="rounded-md bg-destructive/10 px-4 py-6 text-center text-sm text-destructive"
      >
        {state.message}
      </div>
    );
  }
  if (state.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-accent">
          <Building2Icon className="size-6 text-primary" aria-hidden />
        </span>
        <p className="text-sm text-muted-foreground">
          Belum ada organisasi. Tambahkan merchant pertama.
        </p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Organisasi</TableHead>
          <TableHead>Domain</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Pengguna</TableHead>
          <TableHead>Dibuat</TableHead>
          <TableHead className="w-px text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {state.items.map((o) => (
          <TableRow key={o.id}>
            <TableCell>
              <div className="font-medium">{o.name}</div>
              <div className="font-mono text-xs text-muted-foreground">{o.code}</div>
            </TableCell>
            <TableCell className="font-mono text-sm">
              {o.origin || (
                <span className="font-sans text-muted-foreground">Belum ada domain</span>
              )}
            </TableCell>
            <TableCell>
              <Badge variant={o.status === "active" ? "success" : "secondary"}>
                {o.status === "active" ? "Aktif" : "Nonaktif"}
              </Badge>
            </TableCell>
            <TableCell className="text-right tabular-nums">{o.user_count}</TableCell>
            <TableCell className="whitespace-nowrap text-muted-foreground">
              {o.created_at ? formatDate(o.created_at) : "—"}
            </TableCell>
            <TableCell>
              <div className="flex items-center justify-end gap-1">
                {canStaff ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Pengguna ${o.name}`}
                    onClick={() => onStaff(o)}
                  >
                    <UsersIcon aria-hidden />
                  </Button>
                ) : null}
                {canEdit ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Ubah ${o.name}`}
                    onClick={() => onEdit(o)}
                  >
                    <PencilIcon aria-hidden />
                  </Button>
                ) : null}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

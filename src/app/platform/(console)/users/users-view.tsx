"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon, UserCogIcon } from "lucide-react";
import { errorMessage, type PaginationOutput } from "@/lib/api";
import { accessApi, type AccessUserOutput } from "@/lib/access-api";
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
import { UserRolesDialog } from "./user-roles-dialog";

const PAGE_SIZE = 10;

// One state value per list: every list shows loading, empty and error states.
type ListState =
  | { kind: "loading" }
  | { kind: "ok"; items: AccessUserOutput[]; pagination: PaginationOutput }
  | { kind: "error"; message: string };

export function UsersView() {
  const { can } = useAuth();
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);
  const [state, setState] = React.useState<ListState>({ kind: "loading" });
  const [editing, setEditing] = React.useState<AccessUserOutput | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [reload, setReload] = React.useState(0);

  // A new search starts from page 1.
  React.useEffect(() => setPage(1), [debouncedSearch]);

  React.useEffect(() => {
    const ctrl = new AbortController();
    setState((prev) => (prev.kind === "ok" ? prev : { kind: "loading" }));
    accessApi
      .listUsers({ page, page_size: PAGE_SIZE, search: debouncedSearch }, ctrl.signal)
      .then((out) => setState({ kind: "ok", items: out.items, pagination: out.pagination }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted)
          setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat pengguna.") });
      });
    return () => ctrl.abort();
  }, [page, debouncedSearch, reload]);

  const pagination = state.kind === "ok" ? state.pagination : null;
  const canEdit = can("user_role.manage");

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Pengguna</h1>
        <p className="text-sm text-muted-foreground">
          Peran yang dipegang setiap pengguna platform dan organisasi.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Daftar pengguna</CardTitle>
          <CardDescription>
            {pagination
              ? `${pagination.total_items} pengguna`
              : "Cari nama, email, atau organisasi"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-sm">
            <Input
              startAdornment={<SearchIcon aria-hidden />}
              placeholder="Cari…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari pengguna"
            />
          </div>

          <UsersTable
            state={state}
            canEdit={canEdit}
            onEdit={(u) => {
              setEditing(u);
              setDialogOpen(true);
            }}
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

      <UserRolesDialog
        user={editing}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSaved={() => setReload((n) => n + 1)}
      />
    </div>
  );
}

interface UsersTableProps {
  state: ListState;
  canEdit: boolean;
  onEdit: (user: AccessUserOutput) => void;
}

function UsersTable({ state, canEdit, onEdit }: UsersTableProps) {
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
      <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-12 text-center">
        <UserCogIcon className="size-8 text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">Tidak ada pengguna yang cocok.</p>
      </div>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pengguna</TableHead>
          <TableHead>Organisasi</TableHead>
          <TableHead>Peran</TableHead>
          {canEdit ? <TableHead className="w-px text-right">Aksi</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {state.items.map((u) => (
          <TableRow key={u.id}>
            <TableCell>
              <div className="font-medium">{u.full_name}</div>
              <div className="text-sm text-muted-foreground">{u.email}</div>
            </TableCell>
            <TableCell className="text-muted-foreground">
              {u.organization_name || "Platform"}
            </TableCell>
            <TableCell>
              <div className="flex flex-wrap gap-1">
                {u.roles.length === 0 ? (
                  <span className="text-sm text-muted-foreground">—</span>
                ) : (
                  u.roles.map((r) => (
                    <Badge key={r.id} variant="info">
                      {r.name}
                    </Badge>
                  ))
                )}
              </div>
            </TableCell>
            {canEdit ? (
              <TableCell className="text-right">
                <Button variant="outline" size="sm" onClick={() => onEdit(u)}>
                  Atur peran
                </Button>
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, SearchIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { driverApi, type DriverOutput } from "@/lib/driver-api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ConfirmDeleteDialog } from "../items/confirm-delete-dialog";
import { DriverFormDialog } from "./driver-form-dialog";
import { DriverPasswordDialog } from "./driver-password-dialog";
import { DriverQrDialog } from "./driver-qr-dialog";
import { DriversTable, type ListState } from "./drivers-table";

const PAGE_SIZE = 10;

export function DriversView() {
  const { can } = useAuth();
  const canManage = can("user.manage");
  const canQr = can("driver_qr.manage");
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);
  const [state, setState] = React.useState<ListState>({ kind: "loading" });

  const [editing, setEditing] = React.useState<DriverOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [target, setTarget] = React.useState<DriverOutput | null>(null);
  const [passwordOpen, setPasswordOpen] = React.useState(false);
  const [qrOpen, setQrOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);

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
      const out = await driverApi.list(
        { page, page_size: PAGE_SIZE, search: debouncedSearch },
        ctrl.signal,
      );
      if (ctrl.signal.aborted) return;
      setState({ kind: "ok", items: out.items, pagination: out.pagination });
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat driver.") });
    }
  }, [page, debouncedSearch]);

  React.useEffect(() => {
    void fetchList();
    return () => abortRef.current?.abort();
  }, [fetchList]);

  async function doDelete() {
    if (!target) return;
    try {
      toast.success(await driverApi.remove(target.id));
      // Step back a page if we just deleted the last row on it.
      if (state.kind === "ok" && state.items.length === 1 && page > 1) setPage(page - 1);
      else void fetchList();
    } catch (err) {
      toast.error(errorMessage(err, "Tidak dapat menghapus driver."));
    }
  }

  const pagination = state.kind === "ok" ? state.pagination : null;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Driver</h1>
        <p className="text-sm text-muted-foreground">
          Akun driver, status aktif, dan QR untuk pelanggan.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Daftar driver</CardTitle>
            <CardDescription>
              {pagination ? `${pagination.total_items} driver` : "Cari nama atau nomor telepon"}
            </CardDescription>
          </div>
          {canManage ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon aria-hidden />
              Tambah driver
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-sm">
            <Input
              startAdornment={<SearchIcon aria-hidden />}
              placeholder="Cari nama atau nomor…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari driver"
            />
          </div>

          <DriversTable
            state={state}
            canManage={canManage}
            canQr={canQr}
            onEdit={(d) => {
              setEditing(d);
              setFormOpen(true);
            }}
            onPassword={(d) => {
              setTarget(d);
              setPasswordOpen(true);
            }}
            onQr={(d) => {
              setTarget(d);
              setQrOpen(true);
            }}
            onDelete={(d) => {
              setTarget(d);
              setDeleteOpen(true);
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

      <DriverFormDialog
        driver={editing}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={() => void fetchList()}
      />
      <DriverPasswordDialog driver={target} open={passwordOpen} onOpenChange={setPasswordOpen} />
      <DriverQrDialog
        driver={target}
        open={qrOpen}
        onOpenChange={setQrOpen}
        onChanged={() => void fetchList()}
      />
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        name={target?.full_name ?? ""}
        onConfirm={doDelete}
      />
    </div>
  );
}

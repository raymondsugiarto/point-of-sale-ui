"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from "lucide-react";
import { errorMessage } from "@/lib/api";
import { customerAdminApi, type CustomerDetailOutput } from "@/lib/customer-admin-api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CustomerOrdersDialog } from "./customer-orders-dialog";
import { CustomersTable, type ListState } from "./customers-table";

const PAGE_SIZE = 10;

/** The customers who registered through a driver's QR, with their points and transactions. */
export function CustomersView() {
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);
  const [state, setState] = React.useState<ListState>({ kind: "loading" });
  const [selected, setSelected] = React.useState<CustomerDetailOutput | null>(null);
  const [open, setOpen] = React.useState(false);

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
      const out = await customerAdminApi.list(
        { page, page_size: PAGE_SIZE, search: debouncedSearch },
        ctrl.signal,
      );
      if (ctrl.signal.aborted) return;
      setState({ kind: "ok", items: out.items, pagination: out.pagination });
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat pelanggan.") });
    }
  }, [page, debouncedSearch]);

  React.useEffect(() => {
    void fetchList();
    return () => abortRef.current?.abort();
  }, [fetchList]);

  const pagination = state.kind === "ok" ? state.pagination : null;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Pelanggan</h1>
        <p className="text-sm text-muted-foreground">
          Pelanggan yang sudah mendaftar, poinnya, dan transaksinya.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar pelanggan</CardTitle>
          <CardDescription>
            {pagination ? `${pagination.total_items} pelanggan` : "Cari nama atau nomor HP"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-sm">
            <Input
              startAdornment={<SearchIcon aria-hidden />}
              placeholder="Cari nama atau nomor…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari pelanggan"
            />
          </div>

          <CustomersTable
            state={state}
            onOpen={(c) => {
              setSelected(c);
              setOpen(true);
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

      <CustomerOrdersDialog customer={selected} open={open} onOpenChange={setOpen} />
    </div>
  );
}

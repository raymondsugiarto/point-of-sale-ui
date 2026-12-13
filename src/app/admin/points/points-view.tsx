"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon, Loader2Icon, SaveIcon, SearchIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { itemApi } from "@/lib/item-api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PointsTable, type ListState } from "./points-table";

const PAGE_SIZE = 20;

/** Where the admin sets how many points each item earns a customer, and checks them all at a glance. */
export function PointsView() {
  const { can } = useAuth();
  const canManage = can("item.manage");
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);
  const [state, setState] = React.useState<ListState>({ kind: "loading" });
  // Points typed per item id; kept while paging so one save can cover several pages.
  const [edits, setEdits] = React.useState<Record<string, string>>({});
  const [saving, setSaving] = React.useState(false);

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
      const out = await itemApi.list(
        { page, page_size: PAGE_SIZE, search: debouncedSearch },
        ctrl.signal,
      );
      if (ctrl.signal.aborted) return;
      setState({ kind: "ok", items: out.items, pagination: out.pagination });
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat item.") });
    }
  }, [page, debouncedSearch]);

  React.useEffect(() => {
    void fetchList();
    return () => abortRef.current?.abort();
  }, [fetchList]);

  // Only items whose typed value differs from the saved one count as changes.
  const saved = React.useRef<Record<string, number>>({});
  if (state.kind === "ok") {
    for (const it of state.items) saved.current[it.id] = it.points_earned;
  }
  const changes = Object.entries(edits).filter(
    ([id, v]) => v !== "" && Number.parseInt(v, 10) !== saved.current[id],
  );

  async function saveAll() {
    setSaving(true);
    let failed = 0;
    for (const [id, v] of changes) {
      try {
        await itemApi.update(id, { points_earned: Number.parseInt(v, 10) });
        setEdits((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      } catch {
        failed += 1;
      }
    }
    setSaving(false);
    if (failed > 0) toast.error(`${failed} item gagal disimpan. Coba lagi.`);
    else toast.success("Poin item disimpan");
    void fetchList();
  }

  const pagination = state.kind === "ok" ? state.pagination : null;

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Poin item</h1>
        <p className="text-sm text-muted-foreground">
          Poin yang didapat pelanggan terdaftar untuk setiap item yang dibeli. Poin masuk saat
          pesanan diambil.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Daftar item</CardTitle>
            <CardDescription>
              {pagination ? `${pagination.total_items} item` : "Cari nama atau kode"}
            </CardDescription>
          </div>
          {canManage ? (
            <Button onClick={() => void saveAll()} disabled={saving || changes.length === 0}>
              {saving ? (
                <Loader2Icon className="animate-spin" aria-hidden />
              ) : (
                <SaveIcon aria-hidden />
              )}
              Simpan{changes.length > 0 ? ` (${changes.length})` : ""}
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-sm">
            <Input
              startAdornment={<SearchIcon aria-hidden />}
              placeholder="Cari nama atau kode…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari item"
            />
          </div>

          <PointsTable
            state={state}
            canManage={canManage}
            edits={edits}
            onEdit={(id, value) => setEdits((prev) => ({ ...prev, [id]: value }))}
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
    </div>
  );
}

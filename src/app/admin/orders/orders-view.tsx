"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { errorMessage } from "@/lib/api";
import { orderApi, type OrderOutput } from "@/lib/order-api";
import { OrderDetailDialog } from "@/components/order/order-detail-dialog";
import { OrdersTable, type OrderListState } from "@/components/order/orders-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const PAGE_SIZE = 10;

/** Every transaction of the organization: driver walk-in sales and customer orders. */
export function OrdersView() {
  const [page, setPage] = React.useState(1);
  const [state, setState] = React.useState<OrderListState>({ kind: "loading" });
  const [detail, setDetail] = React.useState<OrderOutput | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);

  // Abort the previous request so a slow old response can't overwrite a newer one.
  const abortRef = React.useRef<AbortController | null>(null);
  const fetchList = React.useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setState((prev) => (prev.kind === "ok" ? prev : { kind: "loading" }));
    try {
      const out = await orderApi.list({ page, page_size: PAGE_SIZE }, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setState({ kind: "ok", items: out.items, pagination: out.pagination });
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat pesanan.") });
    }
  }, [page]);

  React.useEffect(() => {
    void fetchList();
    return () => abortRef.current?.abort();
  }, [fetchList]);

  const pagination = state.kind === "ok" ? state.pagination : null;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Pesanan</h1>
        <p className="text-sm text-muted-foreground">
          Semua transaksi: penjualan driver dan pesanan pelanggan.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daftar transaksi</CardTitle>
          <CardDescription>
            {pagination ? `${pagination.total_items} transaksi` : "Terbaru di atas"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <OrdersTable
            state={state}
            onOpen={(o) => {
              setDetail(o);
              setDetailOpen(true);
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

      <OrderDetailDialog
        order={detail}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onChanged={() => void fetchList()}
      />
    </div>
  );
}

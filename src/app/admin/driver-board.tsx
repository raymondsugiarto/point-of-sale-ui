"use client";

import * as React from "react";
import { PlayIcon, ReceiptTextIcon, SquareIcon } from "lucide-react";
import { errorMessage } from "@/lib/api";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { stockSessionApi, type StockSessionOutput } from "@/lib/stock-session-api";
import { SaleDialog } from "@/components/stock-session/sale-dialog";
import { SessionDetailDialog } from "@/components/stock-session/session-detail-dialog";
import { StartSessionDialog } from "@/components/stock-session/start-session-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type State =
  | { kind: "loading" }
  | { kind: "ok"; latest: StockSessionOutput | null }
  | { kind: "error"; message: string };

/** YYYY-MM-DD of the device's today. */
function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

interface DriverBoardProps {
  /** May record sales (order.create). */
  canSell: boolean;
}

/**
 * A driver's day on one screen: start the session in the morning, watch the items and rupiah sold,
 * record sales as they happen, and close the session in the afternoon with the money held.
 */
export function DriverBoard({ canSell }: DriverBoardProps) {
  const [state, setState] = React.useState<State>({ kind: "loading" });
  const [startOpen, setStartOpen] = React.useState(false);
  const [saleOpen, setSaleOpen] = React.useState(false);
  const [closeOpen, setCloseOpen] = React.useState(false);

  const load = React.useCallback(async (signal?: AbortSignal) => {
    try {
      // A driver only sees their own sessions; the newest one is today's or the last one worked.
      const out = await stockSessionApi.list({ page_size: 1 }, signal);
      if (signal?.aborted) return;
      setState({ kind: "ok", latest: out.items[0] ?? null });
    } catch (err) {
      if (signal?.aborted) return;
      setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat sesi.") });
    }
  }, []);

  React.useEffect(() => {
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  if (state.kind === "loading") return <Skeleton className="h-56 w-full" />;
  if (state.kind === "error") {
    return (
      <div role="alert" className="rounded-md bg-destructive/10 px-4 py-6 text-sm text-destructive">
        {state.message}
      </div>
    );
  }

  const latest = state.latest;
  const isOpen = latest?.status === "OPEN";
  const isToday = latest?.session_date === today();
  const shown = isOpen || isToday ? latest : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Sesi hari ini
          {shown ? (
            <Badge variant={isOpen ? "info" : "secondary"}>{isOpen ? "Berjalan" : "Selesai"}</Badge>
          ) : null}
        </CardTitle>
        <CardDescription>
          {shown
            ? isOpen
              ? `Dimulai ${shown.opened_at ? formatDateTime(shown.opened_at) : ""}`
              : `Ditutup ${shown.closed_at ? formatDateTime(shown.closed_at) : ""}`
            : "Mulai sesi tiap pagi, lalu tutup di sore hari."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {shown ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-accent p-4 text-accent-foreground">
                <p className="text-sm">Item terjual</p>
                <p className="font-heading text-3xl font-bold tabular-nums">
                  {shown.total_sold_qty}
                </p>
                <p className="text-xs opacity-80">dari {shown.total_out_qty} dibawa</p>
              </div>
              <div className="rounded-lg bg-accent p-4 text-accent-foreground">
                <p className="text-sm">Penjualan</p>
                <p className="font-heading text-2xl font-bold tabular-nums">
                  {formatRupiah(shown.total_sales_amount)}
                </p>
                {shown.reported_amount !== null ? (
                  <p className="text-xs opacity-80">
                    Dilaporkan {formatRupiah(shown.reported_amount)}
                  </p>
                ) : null}
              </div>
            </div>
            {!isOpen && shown.amount_variance ? (
              <p role="status" className="text-sm text-destructive">
                Selisih {formatRupiah(shown.amount_variance)} antara laporan dan sistem.
              </p>
            ) : null}
          </>
        ) : (
          <p className="rounded-md border border-dashed py-8 text-center text-sm text-muted-foreground">
            Belum ada sesi hari ini.
          </p>
        )}

        <div className="grid gap-2 sm:grid-cols-2">
          {isOpen && shown ? (
            <>
              {canSell ? (
                <Button className="min-h-12" onClick={() => setSaleOpen(true)}>
                  <ReceiptTextIcon aria-hidden />
                  Catat penjualan
                </Button>
              ) : null}
              <Button variant="outline" className="min-h-12" onClick={() => setCloseOpen(true)}>
                <SquareIcon aria-hidden />
                Tutup sesi
              </Button>
            </>
          ) : (
            <Button className="min-h-12" onClick={() => setStartOpen(true)}>
              <PlayIcon aria-hidden />
              {shown ? "Mulai sesi baru" : "Mulai sesi"}
            </Button>
          )}
        </div>
      </CardContent>

      <StartSessionDialog
        open={startOpen}
        onOpenChange={setStartOpen}
        onSaved={() => void load()}
      />
      {isOpen && shown ? (
        <>
          <SaleDialog
            stockSessionId={shown.id}
            open={saleOpen}
            onOpenChange={setSaleOpen}
            onSaved={() => void load()}
          />
          <SessionDetailDialog
            session={shown}
            canManage
            canSell={canSell}
            open={closeOpen}
            onOpenChange={setCloseOpen}
            onChanged={() => void load()}
          />
        </>
      ) : null}
    </Card>
  );
}

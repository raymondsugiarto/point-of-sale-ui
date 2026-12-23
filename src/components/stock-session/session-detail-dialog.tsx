"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { formatDate, formatDateTime, formatRupiah } from "@/lib/format";
import { orderApi, type PaymentMethod } from "@/lib/order-api";
import { itemApi, type ItemVariantOutput } from "@/lib/item-api";
import { stockSessionApi, type StockSessionOutput } from "@/lib/stock-session-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { Skeleton } from "@/components/ui/skeleton";
import { CloseItemsList } from "./close-items-list";
import { CloseAmount } from "./close-amount";
import { closeGroups, extraAmount, planClose } from "./close-lines";
import { SaleDialog } from "./sale-dialog";

interface SessionDetailDialogProps {
  /** The list row; the dialog loads the full session (with items) itself. */
  session: StockSessionOutput | null;
  canManage: boolean;
  /** May record walk-in sales (order.create). */
  canSell: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after the session was closed so the list reloads. */
  onChanged: () => void;
}

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "CASH", label: "Tunai" },
  { value: "QRIS", label: "QRIS" },
];

/** One session with its carried items; an open session can be closed (Close Shift) with what came back. */
export function SessionDetailDialog({
  session,
  canManage,
  canSell,
  open,
  onOpenChange,
  onChanged,
}: SessionDetailDialogProps) {
  const id = session?.id;
  const [full, setFull] = React.useState<StockSessionOutput | null>(null);
  // Total sold per item typed at closing; what is not yet recorded as a sale becomes one order.
  const [sold, setSold] = React.useState<Record<string, string>>({});
  // The variants and manual sort order of each item, to split and order closing rows.
  const [offered, setOffered] = React.useState<Record<string, ItemVariantOutput[]>>({});
  const [itemOrders, setItemOrders] = React.useState<Record<string, number>>({});
  const [method, setMethod] = React.useState<PaymentMethod>("CASH");
  // The sales money the driver reports at closing (digits only).
  const [reported, setReported] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [closing, setClosing] = React.useState(false);
  const [selling, setSelling] = React.useState(false);

  React.useEffect(() => {
    if (!open || !id) return;
    setFull(null);
    setSold({});
    setReported("");
    setMethod("CASH");
    setError(null);
    const ctrl = new AbortController();
    itemApi
      .list({ page_size: 100 }, ctrl.signal)
      .then((out) => {
        setOffered(Object.fromEntries(out.items.map((it) => [it.id, it.variants])));
        setItemOrders(Object.fromEntries(out.items.map((it) => [it.id, it.sort_order])));
      })
      .catch(() => {
        setOffered({});
        setItemOrders({});
      });
    stockSessionApi
      .get(id, ctrl.signal)
      .then(setFull)
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(errorMessage(err, "Tidak dapat memuat sesi."));
      });
    return () => ctrl.abort();
  }, [open, id]);

  async function reload() {
    if (!full) return;
    setFull(await stockSessionApi.get(full.id));
    onChanged();
  }

  const groups = React.useMemo(
    () => (full ? closeGroups(full.items, offered, itemOrders) : []),
    [full, offered, itemOrders],
  );

  // Close Shift: sales not yet recorded become one walk-in order, the rest of what was carried
  // comes back (return = carried - sold), so the variance is 0 unless sales were recorded separately.
  async function close() {
    if (!full) return;
    const plan = planClose(groups, sold);
    if (plan.error) {
      setError(plan.error);
      return;
    }
    if (reported === "") {
      setError("Isi nominal penjualan yang Anda pegang.");
      return;
    }
    if (plan.extra.length > 0 && !canSell) {
      setError("Anda tidak berhak mencatat penjualan.");
      return;
    }
    setClosing(true);
    setError(null);
    try {
      if (plan.extra.length > 0) {
        await orderApi.create({
          stock_session_id: full.id,
          payment_method: method,
          notes: "Penjualan saat closing",
          items: plan.extra,
        });
      }
      setFull(
        await stockSessionApi.close(full.id, {
          items: plan.returns,
          reported_amount: Number.parseInt(reported, 10),
        }),
      );
      toast.success("Shift selesai");
      onChanged();
    } catch (err) {
      setError(errorMessage(err, "Tidak dapat menutup shift."));
      void reload().catch(() => undefined);
    } finally {
      setClosing(false);
    }
  }

  const isOpen = full?.status === "OPEN";
  const expected = full
    ? full.total_sales_amount + extraAmount(groups, planClose(groups, sold).extra)
    : 0;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              Sesi {session ? formatDate(session.session_date) : ""} · {session?.driver_name}
            </DialogTitle>
            <DialogDescription>
              {full ? (
                <>
                  <Badge variant={isOpen ? "info" : "secondary"}>
                    {isOpen ? "Berjalan" : "Selesai"}
                  </Badge>{" "}
                  {full.closed_at
                    ? `Ditutup ${formatDateTime(full.closed_at)}`
                    : "Isi jumlah terjual per item saat menutup shift."}
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          {!full && !error ? (
            <Skeleton className="h-32 w-full" />
          ) : full ? (
            <CloseItemsList
              groups={groups}
              editable={isOpen && canManage}
              isOpen={isOpen}
              sold={sold}
              onSold={(key, value) => setSold((prev) => ({ ...prev, [key]: value }))}
            />
          ) : null}
          {isOpen && canManage ? (
            <CloseAmount expected={expected} value={reported} onChange={setReported} />
          ) : null}
          {full && !isOpen ? (
            <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 rounded-md border p-3 text-sm">
              <dt className="text-muted-foreground">Penjualan menurut sistem</dt>
              <dd className="tabular-nums">{formatRupiah(full.total_sales_amount)}</dd>
              {full.reported_amount !== null ? (
                <>
                  <dt className="text-muted-foreground">Dilaporkan driver</dt>
                  <dd className="tabular-nums">{formatRupiah(full.reported_amount)}</dd>
                  <dt className="text-muted-foreground">Selisih</dt>
                  <dd
                    className={`tabular-nums ${full.amount_variance ? "text-destructive" : "text-primary"}`}
                  >
                    {formatRupiah(full.amount_variance ?? 0)}
                  </dd>
                </>
              ) : null}
            </dl>
          ) : null}
          {isOpen && canManage && canSell ? (
            <div
              className="flex items-center gap-2"
              role="group"
              aria-label="Pembayaran penjualan closing"
            >
              <span className="text-sm text-muted-foreground">Penjualan baru dibayar:</span>
              {METHODS.map((m) => (
                <Button
                  key={m.value}
                  size="sm"
                  variant={method === m.value ? "default" : "outline"}
                  aria-pressed={method === m.value}
                  onClick={() => setMethod(m.value)}
                >
                  {m.label}
                </Button>
              ))}
            </div>
          ) : null}
          {full?.notes ? (
            <p className="text-sm text-muted-foreground">Catatan: {full.notes}</p>
          ) : null}
          {error ? <FieldError role="alert">{error}</FieldError> : null}

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Tutup
            </Button>
            {isOpen && canSell ? (
              <Button variant="outline" onClick={() => setSelling(true)}>
                Catat penjualan
              </Button>
            ) : null}
            {isOpen && canManage ? (
              <Button onClick={() => void close()} disabled={closing}>
                {closing ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                Selesaikan shift
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {full ? (
        <SaleDialog
          stockSessionId={full.id}
          open={selling}
          onOpenChange={setSelling}
          onSaved={() => void reload()}
        />
      ) : null}
    </>
  );
}

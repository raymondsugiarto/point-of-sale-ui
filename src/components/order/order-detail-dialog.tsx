"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { orderApi, type OrderOutput, type PaymentMethod } from "@/lib/order-api";
import { useAuth } from "@/components/auth-provider";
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
import { ORDER_SOURCE, ORDER_STATUS, PAYMENT_METHOD } from "./order-labels";

interface OrderDetailDialogProps {
  /** The list row; the dialog loads the full order (with its lines) itself. */
  order: OrderOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after the order was picked up so the list behind the dialog reloads. */
  onChanged?: () => void;
}

/** One transaction: who, when, how it was paid and what was sold (variants included). */
export function OrderDetailDialog({
  order,
  open,
  onOpenChange,
  onChanged,
}: OrderDetailDialogProps) {
  const { can } = useAuth();
  const id = order?.id;
  const [method, setMethod] = React.useState<PaymentMethod>("CASH");
  const [busy, setBusy] = React.useState(false);
  const [full, setFull] = React.useState<OrderOutput | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open || !id) return;
    setFull(null);
    setError(null);
    setMethod("CASH");
    const ctrl = new AbortController();
    orderApi
      .get(id, ctrl.signal)
      .then(setFull)
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(errorMessage(err, "Tidak dapat memuat pesanan."));
      });
    return () => ctrl.abort();
  }, [open, id]);

  const o = full ?? order;
  const canPickup = full?.status === "PENDING" && full.source === "CUSTOMER" && can("order.pickup");

  async function pickup() {
    if (!full) return;
    setBusy(true);
    setError(null);
    try {
      setFull(await orderApi.pickup(full.id, { payment_method: method }));
      toast.success("Pesanan diserahkan");
      onChanged?.();
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "CONFLICT"
          ? err.message
          : errorMessage(err, "Tidak dapat menandai pesanan diambil."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-mono text-base">{o?.code}</DialogTitle>
          <DialogDescription>
            {o ? (
              <>
                <Badge variant={o.status === "COMPLETED" ? "success" : "info"}>
                  {ORDER_STATUS[o.status] ?? o.status}
                </Badge>{" "}
                {ORDER_SOURCE[o.source] ?? o.source}
                {o.ordered_at ? ` · ${formatDateTime(o.ordered_at)}` : ""}
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        {o ? (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Pelanggan</dt>
            <dd>{o.customer_name ? `${o.customer_name} (${o.customer_phone})` : "Tanpa akun"}</dd>
            <dt className="text-muted-foreground">Driver</dt>
            <dd>{o.driver_name || "—"}</dd>
            <dt className="text-muted-foreground">Pembayaran</dt>
            <dd>
              {o.payment_method
                ? PAYMENT_METHOD[o.payment_method as keyof typeof PAYMENT_METHOD]
                : "Bayar saat pengambilan"}
            </dd>
            {o.total_points > 0 ? (
              <>
                <dt className="text-muted-foreground">Poin</dt>
                <dd>
                  +{o.total_points.toLocaleString("id-ID")}
                  {o.picked_up_at || !o.customer_name ? "" : " (masuk saat diambil)"}
                </dd>
              </>
            ) : null}
            {o.notes ? (
              <>
                <dt className="text-muted-foreground">Catatan</dt>
                <dd>{o.notes}</dd>
              </>
            ) : null}
          </dl>
        ) : null}

        {!full && !error ? (
          <Skeleton className="h-24 w-full" />
        ) : full ? (
          <ul className="divide-y rounded-md border">
            {full.items.map((it) => (
              <li
                key={`${it.item_id}|${it.variant_id}`}
                className="flex items-baseline justify-between gap-3 px-3 py-2 text-sm"
              >
                <span>
                  {it.qty}× {it.item_name}
                  {it.variant_name ? (
                    <span className="text-muted-foreground"> · {it.variant_name}</span>
                  ) : null}
                </span>
                <span className="tabular-nums">{formatRupiah(it.subtotal)}</span>
              </li>
            ))}
            <li className="flex items-baseline justify-between gap-3 px-3 py-2 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatRupiah(full.total_amount)}</span>
            </li>
          </ul>
        ) : null}
        {canPickup ? (
          <div className="space-y-2" role="group" aria-label="Pembayaran saat diambil">
            <p className="text-sm text-muted-foreground">Dibayar pelanggan dengan:</p>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["CASH", "Tunai"],
                  ["QRIS", "QRIS"],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  type="button"
                  variant={method === value ? "default" : "outline"}
                  aria-pressed={method === value}
                  onClick={() => setMethod(value)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
        {error ? <FieldError role="alert">{error}</FieldError> : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
          {canPickup ? (
            <Button onClick={() => void pickup()} disabled={busy}>
              {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Tandai diambil
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { cartLines, cartTotal, type Cart } from "@/lib/cart";
import { customerApi, type CatalogueItemOutput } from "@/lib/customer-api";
import { formatRupiah } from "@/lib/format";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface OrderDialogProps {
  qrToken: string;
  driverName: string;
  items: CatalogueItemOutput[];
  cart: Cart;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the order code after it was placed. */
  onPlaced: (code: string) => void;
}

/** Last look before ordering: the lines, the total and a note. Orders cannot be cancelled afterwards. */
export function OrderDialog({
  qrToken,
  driverName,
  items,
  cart,
  open,
  onOpenChange,
  onPlaced,
}: OrderDialogProps) {
  const [notes, setNotes] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setNotes("");
    setError(null);
  }, [open]);

  const lines = cartLines(cart).map((l) => {
    const item = items.find((it) => it.id === l.item_id);
    const variant = item?.variants.find((v) => v.id === l.variant_id);
    return {
      key: `${l.item_id}|${l.variant_id ?? ""}`,
      name: `${item?.name ?? "Item"}${variant ? ` · ${variant.name}` : ""}`,
      qty: l.qty,
      amount: l.qty * ((item?.price ?? 0) + (variant?.extra_price ?? 0)),
    };
  });
  const { amount } = cartTotal(cart, items);

  async function place() {
    setBusy(true);
    setError(null);
    try {
      const out = await customerApi.placeOrder({
        qr_token: qrToken,
        notes: notes.trim() || undefined,
        items: cartLines(cart),
      });
      toast.success("Pesanan dikirim");
      onPlaced(out.code);
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "VALIDATION_ERROR"
          ? (err.errors[0]?.message ?? err.message)
          : errorMessage(err, "Tidak dapat mengirim pesanan."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Konfirmasi pesanan</DialogTitle>
          <DialogDescription>
            Diambil dari {driverName}, bayar saat pengambilan. Pesanan tidak bisa dibatalkan.
          </DialogDescription>
        </DialogHeader>
        <ul className="divide-y rounded-md border">
          {lines.map((l) => (
            <li key={l.key} className="flex items-baseline justify-between gap-2 px-3 py-2 text-sm">
              <span>
                {l.qty}× {l.name}
              </span>
              <span className="tabular-nums">{formatRupiah(l.amount)}</span>
            </li>
          ))}
        </ul>
        <p className="flex items-baseline justify-between">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="font-mono text-lg font-semibold tabular-nums">
            {formatRupiah(amount)}
          </span>
        </p>
        <div className="space-y-2">
          <Label htmlFor="order-notes">Catatan (opsional)</Label>
          <Input
            id="order-notes"
            className="text-base"
            maxLength={500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        {error ? <FieldError role="alert">{error}</FieldError> : null}
        <DialogFooter>
          <Button variant="outline" className="min-h-11" onClick={() => onOpenChange(false)}>
            Kembali
          </Button>
          <Button className="min-h-11" onClick={() => void place()} disabled={busy}>
            {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Pesan sekarang
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

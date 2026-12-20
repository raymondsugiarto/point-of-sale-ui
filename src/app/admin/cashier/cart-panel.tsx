"use client";

import { MinusIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { cartRows, setQty, type Cart } from "@/lib/cart";
import { formatRupiah } from "@/lib/format";
import type { ItemOutput } from "@/lib/item-api";
import type { PaymentMethod } from "@/lib/order-api";
import { PAYMENT_METHOD } from "@/components/order/order-labels";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CartPanelProps {
  items: ItemOutput[];
  cart: Cart;
  onCart: (cart: Cart) => void;
  payment: PaymentMethod;
  onPayment: (method: PaymentMethod) => void;
  notes: string;
  onNotes: (notes: string) => void;
  total: number;
  canSubmit: boolean;
  submitting: boolean;
  onSubmit: () => void;
}

const METHODS: PaymentMethod[] = ["CASH", "QRIS"];

/** The cashier's cart: quantities, payment method, notes and the button that creates the order. */
export function CartPanel(props: CartPanelProps) {
  const { items, cart, onCart, payment, onPayment, notes, onNotes } = props;
  const rows = cartRows(cart, items);

  return (
    <Card className="lg:sticky lg:top-4">
      <CardHeader>
        <CardTitle>Keranjang</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada item. Pilih item di sebelah kiri untuk memulai.
          </p>
        ) : (
          <ul className="divide-y">
            {rows.map((r) => {
              const label = r.variantName ? `${r.itemName} ${r.variantName}` : r.itemName;
              return (
                <li key={r.key} className="space-y-2 py-3 first:pt-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium">{label}</p>
                    <p className="text-sm tabular-nums">{formatRupiah(r.qty * r.unitPrice)}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {formatRupiah(r.unitPrice)} per item
                    </p>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Kurangi ${label}`}
                        onClick={() => onCart(setQty(cart, r.key, r.qty - 1))}
                      >
                        {r.qty === 1 ? <Trash2Icon aria-hidden /> : <MinusIcon aria-hidden />}
                      </Button>
                      <span
                        className="w-8 text-center font-semibold tabular-nums"
                        aria-live="polite"
                      >
                        {r.qty}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Tambah ${label}`}
                        onClick={() => onCart(setQty(cart, r.key, r.qty + 1))}
                      >
                        <PlusIcon aria-hidden />
                      </Button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Metode pembayaran</legend>
          <div className="grid grid-cols-2 gap-2">
            {METHODS.map((m) => (
              <Button
                key={m}
                type="button"
                variant={payment === m ? "default" : "outline"}
                aria-pressed={payment === m}
                onClick={() => onPayment(m)}
              >
                {PAYMENT_METHOD[m]}
              </Button>
            ))}
          </div>
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="cashier-notes">Catatan (opsional)</Label>
          <Input
            id="cashier-notes"
            value={notes}
            maxLength={200}
            onChange={(e) => onNotes(e.target.value)}
            placeholder="Contoh: less sugar"
          />
        </div>

        <div className="flex items-baseline justify-between border-t pt-4">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="text-xl font-semibold tabular-nums">{formatRupiah(props.total)}</span>
        </div>

        <Button
          type="button"
          className="w-full"
          disabled={!props.canSubmit || props.submitting}
          onClick={props.onSubmit}
        >
          {props.submitting ? "Memproses..." : "Buat pesanan"}
        </Button>
      </CardContent>
    </Card>
  );
}

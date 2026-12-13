"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { itemApi, type ItemOutput } from "@/lib/item-api";
import { orderApi, type PaymentMethod } from "@/lib/order-api";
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
import { Skeleton } from "@/components/ui/skeleton";

const METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "CASH", label: "Tunai" },
  { value: "QRIS", label: "QRIS" },
];

interface SaleDialogProps {
  stockSessionId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after the sale was saved so the session reloads its sold quantities. */
  onSaved: () => void;
}

/** Create Order for a walk-in customer: pick items and quantities, choose how it was paid. */
export function SaleDialog({ stockSessionId, open, onOpenChange, onSaved }: SaleDialogProps) {
  const [items, setItems] = React.useState<ItemOutput[] | null>(null);
  const [qty, setQty] = React.useState<Record<string, string>>({});
  const [method, setMethod] = React.useState<PaymentMethod>("CASH");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setItems(null);
    setQty({});
    setMethod("CASH");
    setError(null);
    const ctrl = new AbortController();
    itemApi
      .list({ page_size: 100, is_active: true }, ctrl.signal)
      .then((out) => setItems(out.items))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(errorMessage(err, "Tidak dapat memuat item."));
      });
    return () => ctrl.abort();
  }, [open]);

  // qty is keyed "<item id>|<variant id>" (variant id empty for an item without variants).
  const lines = Object.entries(qty)
    .map(([key, raw]) => {
      const [item_id = "", variant_id = ""] = key.split("|");
      return { item_id, variant_id: variant_id || undefined, qty: Number.parseInt(raw, 10) };
    })
    .filter((l) => Number.isFinite(l.qty) && l.qty > 0);
  const total = lines.reduce(
    (sum, l) => sum + l.qty * (items?.find((it) => it.id === l.item_id)?.price ?? 0),
    0,
  );

  async function save() {
    if (lines.length === 0) {
      setError("Isi jumlah minimal satu item.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await orderApi.create({
        stock_session_id: stockSessionId,
        payment_method: method,
        items: lines,
      });
      toast.success("Penjualan tersimpan");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "CONFLICT"
          ? "Shift ini sudah selesai, penjualan tidak bisa ditambahkan."
          : errorMessage(err, "Tidak dapat menyimpan penjualan."),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Catat penjualan</DialogTitle>
          <DialogDescription>
            Isi jumlah yang dibeli pelanggan, lalu pilih cara bayar.
          </DialogDescription>
        </DialogHeader>

        {items === null && !error ? (
          <Skeleton className="h-32 w-full" />
        ) : items && items.length === 0 ? (
          <p className="rounded-md border border-dashed py-6 text-center text-sm text-muted-foreground">
            Belum ada item yang dijual. Minta admin menambahkannya di menu Item.
          </p>
        ) : (
          <ul className="divide-y rounded-md border">
            {(items ?? []).map((it) => {
              // An item with active variants is sold per variant; one without, as a single line.
              const options = it.variants.filter((v) => v.is_active);
              const rows =
                options.length > 0
                  ? options.map((v) => ({
                      key: `${it.id}|${v.id}`,
                      label:
                        v.extra_price > 0 ? `${v.name} (+${formatRupiah(v.extra_price)})` : v.name,
                    }))
                  : [{ key: `${it.id}|`, label: "" }];
              return (
                <li key={it.id} className="space-y-2 px-3 py-2">
                  <p className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-medium">{it.name}</span>
                    <span className="text-xs text-muted-foreground">{formatRupiah(it.price)}</span>
                  </p>
                  {rows.map((row) => (
                    <div key={row.key} className="flex items-center gap-3">
                      <Label
                        htmlFor={`sale-${row.key}`}
                        className="min-w-0 flex-1 truncate font-normal"
                      >
                        {row.label || "Jumlah"}
                      </Label>
                      <Input
                        id={`sale-${row.key}`}
                        inputMode="numeric"
                        placeholder="0"
                        aria-label={row.label ? `${it.name} ${row.label}` : it.name}
                        className="w-24 text-base sm:text-sm"
                        value={qty[row.key] ?? ""}
                        onChange={(e) =>
                          setQty((prev) => ({
                            ...prev,
                            [row.key]: e.target.value.replace(/\D/g, ""),
                          }))
                        }
                      />
                    </div>
                  ))}
                </li>
              );
            })}
          </ul>
        )}

        <div className="space-y-2">
          <Label>Cara bayar</Label>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Cara bayar">
            {METHODS.map((m) => (
              <Button
                key={m.value}
                type="button"
                variant={method === m.value ? "default" : "outline"}
                aria-pressed={method === m.value}
                className="min-h-11"
                onClick={() => setMethod(m.value)}
              >
                {m.label}
              </Button>
            ))}
          </div>
        </div>
        <p className="flex items-baseline justify-between text-sm">
          <span className="text-muted-foreground">Total</span>
          <span className="font-mono text-lg font-semibold tabular-nums">
            {formatRupiah(total)}
          </span>
        </p>
        {error ? <FieldError role="alert">{error}</FieldError> : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={() => void save()} disabled={saving || !items?.length}>
            {saving ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Simpan penjualan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

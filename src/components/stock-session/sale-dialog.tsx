"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { itemApi, type ItemOutput } from "@/lib/item-api";
import { orderApi } from "@/lib/order-api";
import { cn } from "@/lib/utils";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  buildSaleGroups,
  parseQty,
  sumSaleAmount,
  sumSaleQty,
  toOrderLines,
  type SaleRow,
} from "./sale-lines";

interface SaleDialogProps {
  stockSessionId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after the sale was saved so the session reloads its sold quantities. */
  onSaved: () => void;
}

function saveErrorMessage(err: unknown): string {
  return err instanceof ApiError && err.code === "CONFLICT"
    ? "Shift ini sudah selesai, penjualan tidak bisa ditambahkan."
    : errorMessage(err, "Tidak dapat menyimpan penjualan.");
}

interface QtyAmountCellProps {
  row: SaleRow;
  channel: "QRIS" | "Tunai";
  value: string;
  onChange: (value: string) => void;
}

function QtyAmountCell({ row, channel, value, onChange }: QtyAmountCellProps) {
  const qty = parseQty(value);
  const amount = qty * row.unitPrice;
  return (
    <div className="flex items-center justify-end gap-2">
      <Input
        inputMode="numeric"
        placeholder="0"
        aria-label={`${channel} ${row.ariaLabel}`}
        className="h-9 w-16 text-right text-base sm:w-20 sm:text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
      />
      <span className="text-muted-foreground" aria-hidden>
        -
      </span>
      <span
        className={cn(
          "min-w-24 text-right tabular-nums",
          amount > 0 ? "font-medium text-foreground" : "text-muted-foreground",
        )}
      >
        {formatRupiah(amount)}
      </span>
    </div>
  );
}

/** Record walk-in sales in a table split by QRIS and Tunai; each non-empty column saves as an order. */
export function SaleDialog({ stockSessionId, open, onOpenChange, onSaved }: SaleDialogProps) {
  const [items, setItems] = React.useState<ItemOutput[] | null>(null);
  const [qrisQty, setQrisQty] = React.useState<Record<string, string>>({});
  const [cashQty, setCashQty] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setItems(null);
    setQrisQty({});
    setCashQty({});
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

  const groups = React.useMemo(() => buildSaleGroups(items ?? []), [items]);
  const qrisTotal = sumSaleAmount(groups, qrisQty);
  const cashTotal = sumSaleAmount(groups, cashQty);
  const qrisCount = sumSaleQty(groups, qrisQty);
  const cashCount = sumSaleQty(groups, cashQty);

  async function save() {
    const qrisLines = toOrderLines(groups, qrisQty);
    const cashLines = toOrderLines(groups, cashQty);
    if (qrisLines.length === 0 && cashLines.length === 0) {
      setError("Isi jumlah minimal satu item di kolom QRIS atau Tunai.");
      return;
    }
    setSaving(true);
    setError(null);
    let qrisSaved = false;
    try {
      if (qrisLines.length > 0) {
        await orderApi.create({
          stock_session_id: stockSessionId,
          payment_method: "QRIS",
          items: qrisLines,
        });
        qrisSaved = true;
      }
      if (cashLines.length > 0) {
        await orderApi.create({
          stock_session_id: stockSessionId,
          payment_method: "CASH",
          items: cashLines,
        });
      }
      toast.success(
        qrisLines.length > 0 && cashLines.length > 0
          ? "Penjualan QRIS dan Tunai tersimpan"
          : "Penjualan tersimpan",
      );
      onSaved();
      onOpenChange(false);
    } catch (err) {
      if (qrisSaved) {
        // Clear saved QRIS quantities so retrying only sends the failed Tunai order.
        setQrisQty({});
        onSaved();
        setError(
          `Penjualan QRIS sudah tersimpan, tetapi Tunai gagal disimpan: ${saveErrorMessage(err)}`,
        );
      } else {
        setError(saveErrorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Catat penjualan</DialogTitle>
          <DialogDescription>
            Isi jumlah yang terjual pada kolom QRIS dan/atau Tunai. Sistem otomatis menghitung harga
            beserta tambahan varian.
          </DialogDescription>
        </DialogHeader>

        {items === null && !error ? (
          <Skeleton className="h-40 w-full" />
        ) : items && items.length === 0 ? (
          <p className="rounded-md border border-dashed py-6 text-center text-sm text-muted-foreground">
            Belum ada item yang dijual. Minta admin menambahkannya di menu Item.
          </p>
        ) : (
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">QRIS</TableHead>
                  <TableHead className="text-right">Tunai</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groups.map(({ item, hasVariants, rows }) => (
                  <React.Fragment key={item.id}>
                    {hasVariants ? (
                      <TableRow className="bg-muted/30">
                        <TableCell colSpan={3}>
                          <span className="font-medium">{item.name}</span>
                          <span className="ml-2 text-xs text-muted-foreground">
                            Harga dasar {formatRupiah(item.price)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ) : null}
                    {rows.map((r) => (
                      <TableRow key={r.key}>
                        <TableCell className={cn(hasVariants && "pl-7")}>
                          <div className="font-medium">{r.label}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatRupiah(r.unitPrice)}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <QtyAmountCell
                            row={r}
                            channel="QRIS"
                            value={qrisQty[r.key] ?? ""}
                            onChange={(v) => setQrisQty((prev) => ({ ...prev, [r.key]: v }))}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <QtyAmountCell
                            row={r}
                            channel="Tunai"
                            value={cashQty[r.key] ?? ""}
                            onChange={(v) => setCashQty((prev) => ({ ...prev, [r.key]: v }))}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </React.Fragment>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="font-semibold">Total</TableCell>
                  <TableCell className="text-right">
                    <div className="font-mono font-semibold tabular-nums">
                      {formatRupiah(qrisTotal)}
                    </div>
                    <div className="text-xs font-normal text-muted-foreground">
                      Total QRIS ({qrisCount})
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="font-mono font-semibold tabular-nums">
                      {formatRupiah(cashTotal)}
                    </div>
                    <div className="text-xs font-normal text-muted-foreground">
                      Total Tunai ({cashCount})
                    </div>
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        )}

        <p className="flex items-baseline justify-between text-sm">
          <span className="text-muted-foreground">Total penjualan (QRIS + Tunai)</span>
          <span className="font-mono text-lg font-semibold tabular-nums">
            {formatRupiah(qrisTotal + cashTotal)}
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

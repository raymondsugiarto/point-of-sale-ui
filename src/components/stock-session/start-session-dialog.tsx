"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { driverApi, type DriverOutput } from "@/lib/driver-api";
import { itemApi, type ItemOutput } from "@/lib/item-api";
import { sortItems } from "@/lib/item-sort";
import { stockSessionApi } from "@/lib/stock-session-api";
import { useItemView } from "@/hooks/use-item-view";
import { ItemViewToolbar } from "./item-view-toolbar";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

interface StartSessionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** An admin (stock_session.manage_all) starts the shift for a driver they pick. */
  pickDriver?: boolean;
  onSaved: () => void;
}

/** Start Shift: the driver enters how many of each item they carry; items left at 0 are not carried. */
export function StartSessionDialog({
  open,
  onOpenChange,
  pickDriver,
  onSaved,
}: StartSessionDialogProps) {
  const [items, setItems] = React.useState<ItemOutput[] | null>(null);
  const [qty, setQty] = React.useState<Record<string, string>>({});
  const [notes, setNotes] = React.useState("");
  const [drivers, setDrivers] = React.useState<DriverOutput[]>([]);
  const [driverId, setDriverId] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const view = useItemView();
  const shown = React.useMemo(
    () =>
      sortItems(items ?? [], view.sort, (it) => ({
        name: it.name,
        price: it.price,
        order: it.sort_order,
      })),
    [items, view.sort],
  );

  React.useEffect(() => {
    if (!open) return;
    setItems(null);
    setQty({});
    setNotes("");
    setDriverId("");
    setError(null);
    const ctrl = new AbortController();
    if (pickDriver) {
      driverApi
        .list({ page_size: 100 }, ctrl.signal)
        .then((out) => setDrivers(out.items))
        .catch((err: unknown) => {
          if (!ctrl.signal.aborted) setError(errorMessage(err, "Tidak dapat memuat driver."));
        });
    }
    itemApi
      .list({ page_size: 100, is_active: true }, ctrl.signal)
      .then((out) => setItems(out.items))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(errorMessage(err, "Tidak dapat memuat item."));
      });
    return () => ctrl.abort();
  }, [open, pickDriver]);

  async function start() {
    const lines = Object.entries(qty)
      .map(([item_id, raw]) => ({ item_id, out_qty: Number.parseInt(raw, 10) }))
      .filter((l) => Number.isFinite(l.out_qty) && l.out_qty > 0);
    if (pickDriver && !driverId) {
      setError("Pilih driver dulu.");
      return;
    }
    if (lines.length === 0) {
      setError("Isi jumlah minimal satu item.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await stockSessionApi.start({
        driver_id: pickDriver ? driverId : undefined,
        notes: notes.trim() || undefined,
        items: lines,
      });
      toast.success("Shift dimulai");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "CONFLICT"
          ? "Anda masih punya sesi yang berjalan. Selesaikan dulu sebelum memulai yang baru."
          : errorMessage(err, "Tidak dapat memulai shift."),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Mulai shift</DialogTitle>
          <DialogDescription>
            Isi jumlah barang yang Anda bawa hari ini, termasuk pesanan pelanggan.
          </DialogDescription>
        </DialogHeader>

        {pickDriver ? (
          <div className="space-y-2">
            <Label htmlFor="start-driver">Driver</Label>
            <Select<string>
              value={driverId}
              onValueChange={(v) => setDriverId(v ?? "")}
              items={drivers.map((d) => ({ value: d.id, label: d.full_name }))}
            >
              <SelectTrigger id="start-driver">
                <SelectValue placeholder="Pilih driver" />
              </SelectTrigger>
              <SelectContent>
                {drivers.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}

        {items === null && !error ? (
          <Skeleton className="h-32 w-full" />
        ) : items && items.length === 0 ? (
          <p className="rounded-md border border-dashed py-6 text-center text-sm text-muted-foreground">
            Belum ada item yang dijual. Minta admin menambahkannya di menu Item.
          </p>
        ) : (
          <>
            <ItemViewToolbar
              sort={view.sort}
              layout={view.layout}
              onSort={view.setSort}
              onLayout={view.setLayout}
            />
            <ul
              className={cn(
                view.layout === "grid" ? "grid grid-cols-2 gap-2" : "divide-y rounded-md border",
              )}
            >
              {shown.map((it) => (
                <li
                  key={it.id}
                  className={cn(
                    "flex gap-3 px-3 py-2",
                    view.layout === "grid" ? "flex-col rounded-md border" : "items-center",
                  )}
                >
                  <Label htmlFor={`qty-${it.id}`} className="min-w-0 flex-1 font-normal">
                    <span className="block truncate font-medium">{it.name}</span>
                    <span className="text-xs text-muted-foreground">{formatRupiah(it.price)}</span>
                  </Label>
                  <Input
                    id={`qty-${it.id}`}
                    inputMode="numeric"
                    placeholder="0"
                    className={cn(
                      "text-base sm:text-sm",
                      view.layout === "grid" ? "w-full" : "w-24",
                    )}
                    value={qty[it.id] ?? ""}
                    onChange={(e) =>
                      setQty((prev) => ({ ...prev, [it.id]: e.target.value.replace(/\D/g, "") }))
                    }
                  />
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="space-y-2">
          <Label htmlFor="session-notes">Catatan (opsional)</Label>
          <Input
            id="session-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1000}
          />
        </div>
        {error ? <FieldError role="alert">{error}</FieldError> : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={() => void start()} disabled={saving || !items?.length}>
            {saving ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Mulai shift
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

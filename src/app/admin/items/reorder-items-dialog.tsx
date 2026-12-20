"use client";

import * as React from "react";
import { ArrowDownIcon, ArrowUpIcon, GripVerticalIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { itemApi, type ItemOutput } from "@/lib/item-api";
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
import { Skeleton } from "@/components/ui/skeleton";

interface ReorderItemsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (from === to || to < 0 || to >= list.length) return list;
  const next = [...list];
  const [picked] = next.splice(from, 1);
  next.splice(to, 0, picked as T);
  return next;
}

/** Arrange the manual item order (drag a row, or use the arrows); it applies to every outlet. */
export function ReorderItemsDialog({ open, onOpenChange, onSaved }: ReorderItemsDialogProps) {
  const [items, setItems] = React.useState<ItemOutput[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [dragFrom, setDragFrom] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setItems(null);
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

  async function save() {
    if (!items) return;
    setSaving(true);
    setError(null);
    try {
      await itemApi.reorder(items.map((it) => it.id));
      toast.success("Urutan item disimpan");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, "Tidak dapat menyimpan urutan."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Atur urutan item</DialogTitle>
          <DialogDescription>
            Geser baris atau pakai tombol panah. Urutan ini dipakai di semua outlet, termasuk saat
            mulai dan akhiri shift.
          </DialogDescription>
        </DialogHeader>

        {items === null && !error ? (
          <Skeleton className="h-40 w-full" />
        ) : items && items.length === 0 ? (
          <p className="rounded-md border border-dashed py-6 text-center text-sm text-muted-foreground">
            Belum ada item aktif.
          </p>
        ) : (
          <ul className="divide-y rounded-md border">
            {items?.map((it, i) => (
              <li
                key={it.id}
                draggable
                onDragStart={() => setDragFrom(i)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragFrom !== null) setItems((prev) => prev && move(prev, dragFrom, i));
                  setDragFrom(null);
                }}
                onDragEnd={() => setDragFrom(null)}
                className={cn(
                  "flex items-center gap-2 px-2 py-2",
                  dragFrom === i && "bg-muted opacity-60",
                )}
              >
                <GripVerticalIcon
                  className="size-4 shrink-0 cursor-grab text-muted-foreground"
                  aria-hidden
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{it.name}</p>
                  <p className="text-xs text-muted-foreground">{formatRupiah(it.price)}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Naikkan ${it.name}`}
                  disabled={i === 0}
                  onClick={() => setItems((prev) => prev && move(prev, i, i - 1))}
                >
                  <ArrowUpIcon aria-hidden />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Turunkan ${it.name}`}
                  disabled={i === items.length - 1}
                  onClick={() => setItems((prev) => prev && move(prev, i, i + 1))}
                >
                  <ArrowDownIcon aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {error ? <FieldError role="alert">{error}</FieldError> : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={() => void save()} disabled={saving || !items?.length}>
            {saving ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Simpan urutan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

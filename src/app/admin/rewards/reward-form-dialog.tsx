"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { itemApi, type ItemOutput } from "@/lib/item-api";
import { NO_STOCK_LIMIT, rewardApi, type RewardOutput } from "@/lib/reward-api";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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

const NO_ITEM = "none";

interface RewardFormDialogProps {
  /** null = create. */
  reward: RewardOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Adds a reward or edits one: name, points, an optional free item, stock and whether it is offered. */
export function RewardFormDialog({ reward, open, onOpenChange, onSaved }: RewardFormDialogProps) {
  const editing = reward !== null;
  const [items, setItems] = React.useState<ItemOutput[]>([]);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [points, setPoints] = React.useState("");
  const [itemId, setItemId] = React.useState(NO_ITEM);
  const [itemQty, setItemQty] = React.useState("1");
  const [stock, setStock] = React.useState("");
  const [active, setActive] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // The form starts fresh each time the dialog opens.
  React.useEffect(() => {
    if (!open) return;
    setName(reward?.name ?? "");
    setDescription(reward?.description ?? "");
    setPoints(reward ? String(reward.points_cost) : "");
    setItemId(reward?.item_id || NO_ITEM);
    setItemQty(String(reward?.item_qty || 1));
    setStock(reward && reward.stock !== null ? String(reward.stock) : "");
    setActive(reward?.is_active ?? true);
    setError(null);
    const ctrl = new AbortController();
    itemApi
      .list({ page_size: 100 }, ctrl.signal)
      .then((out) => setItems(out.items))
      .catch(() => setItems([]));
    return () => ctrl.abort();
  }, [open, reward]);

  const itemChoices = [
    { value: NO_ITEM, label: "Tanpa item" },
    ...items.map((it) => ({ value: it.id, label: it.name })),
  ];

  async function save() {
    const cost = Number.parseInt(points, 10);
    if (!name.trim()) return setError("Nama wajib diisi.");
    if (!Number.isFinite(cost) || cost < 1) return setError("Poin minimal 1.");
    const qty = itemId === NO_ITEM ? 0 : Number.parseInt(itemQty, 10);
    if (itemId !== NO_ITEM && !(qty >= 1)) return setError("Jumlah item minimal 1.");
    const left = stock.trim() === "" ? null : Number.parseInt(stock, 10);
    if (left !== null && !(left >= 0)) return setError("Stok tidak valid.");

    setSaving(true);
    setError(null);
    try {
      const base = {
        name: name.trim(),
        description: description.trim(),
        points_cost: cost,
        item_qty: qty,
        is_active: active,
      };
      if (reward) {
        await rewardApi.update(reward.id, {
          ...base,
          item_id: itemId === NO_ITEM ? "" : itemId,
          stock: left ?? NO_STOCK_LIMIT,
        });
      } else {
        await rewardApi.create({
          ...base,
          item_id: itemId === NO_ITEM ? undefined : itemId,
          stock: left ?? undefined,
        });
      }
      toast.success(editing ? "Reward disimpan" : "Reward ditambahkan");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "CONFLICT"
          ? "Nama ini sudah dipakai reward lain."
          : errorMessage(err, "Tidak dapat menyimpan reward."),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Ubah reward" : "Tambah reward"}</DialogTitle>
          <DialogDescription>
            Pelanggan menukar poinnya dengan reward ini dan menunjukkan kode penukaran ke driver.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reward-name">Nama</Label>
            <Input id="reward-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="reward-desc">Keterangan (opsional)</Label>
            <Input
              id="reward-desc"
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="reward-points">Poin untuk menukar</Label>
              <Input
                id="reward-points"
                inputMode="numeric"
                value={points}
                onChange={(e) => setPoints(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reward-stock">Stok (kosong = tak terbatas)</Label>
              <Input
                id="reward-stock"
                inputMode="numeric"
                value={stock}
                onChange={(e) => setStock(e.target.value.replace(/\D/g, ""))}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <div className="space-y-2">
              <Label htmlFor="reward-item">Item gratis</Label>
              <Select<string>
                value={itemId}
                onValueChange={(v) => v && setItemId(v)}
                items={itemChoices}
              >
                <SelectTrigger id="reward-item">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {itemChoices.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {itemId !== NO_ITEM ? (
              <div className="space-y-2">
                <Label htmlFor="reward-qty">Jumlah</Label>
                <Input
                  id="reward-qty"
                  inputMode="numeric"
                  value={itemQty}
                  onChange={(e) => setItemQty(e.target.value.replace(/\D/g, ""))}
                />
              </div>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="reward-active"
              checked={active}
              onCheckedChange={(v) => setActive(v === true)}
            />
            <Label htmlFor="reward-active" className="font-normal">
              Aktif (tampil di pelanggan)
            </Label>
          </div>
          {error ? <FieldError role="alert">{error}</FieldError> : null}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Batal
          </Button>
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

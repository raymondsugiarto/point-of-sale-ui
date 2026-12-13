"use client";

import * as React from "react";
import { EyeIcon, EyeOffIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { variantApi, type VariantOutput } from "@/lib/variant-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";

interface VariantsDialogProps {
  variants: VariantOutput[];
  canManage: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after any change so the page reloads its variant list. */
  onChanged: () => void;
}

/** Variant master: list, add, rename, switch on or off, delete (a variant an item offers cannot be deleted). */
export function VariantsDialog({
  variants,
  canManage,
  open,
  onOpenChange,
  onChanged,
}: VariantsDialogProps) {
  const [name, setName] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setName("");
    setEditingId(null);
    setError(null);
  }, [open]);

  async function save() {
    const value = name.trim();
    if (!value) {
      setError("Nama wajib diisi");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (editingId) await variantApi.update(editingId, { name: value });
      else await variantApi.create({ name: value });
      toast.success(editingId ? "Varian disimpan" : "Varian ditambahkan");
      setName("");
      setEditingId(null);
      onChanged();
    } catch (err) {
      setError(errorMessage(err, "Tidak dapat menyimpan varian."));
    } finally {
      setBusy(false);
    }
  }

  async function toggle(v: VariantOutput) {
    try {
      await variantApi.update(v.id, { is_active: !v.is_active });
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "Tidak dapat mengubah varian."));
    }
  }

  async function remove(v: VariantOutput) {
    try {
      toast.success(await variantApi.remove(v.id));
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "Tidak dapat menghapus varian."));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Varian</DialogTitle>
          <DialogDescription>
            Rasa atau pilihan yang bisa dipakai banyak item, misalnya Strawberry atau Caramel. Item
            memilih varian yang dijualnya di form item.
          </DialogDescription>
        </DialogHeader>

        {variants.length === 0 ? (
          <p className="rounded-md border border-dashed py-6 text-center text-sm text-muted-foreground">
            Belum ada varian.
          </p>
        ) : (
          <ul className="divide-y rounded-md border">
            {variants.map((v) => (
              <li key={v.id} className="flex items-center gap-2 px-3 py-2">
                <span className="min-w-0 flex-1 truncate">{v.name}</span>
                {!v.is_active ? <Badge variant="secondary">Nonaktif</Badge> : null}
                {canManage ? (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`${v.is_active ? "Nonaktifkan" : "Aktifkan"} ${v.name}`}
                      onClick={() => void toggle(v)}
                    >
                      {v.is_active ? <EyeIcon aria-hidden /> : <EyeOffIcon aria-hidden />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Ubah ${v.name}`}
                      onClick={() => {
                        setEditingId(v.id);
                        setName(v.name);
                        setError(null);
                      }}
                    >
                      <PencilIcon aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Hapus ${v.name}`}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => void remove(v)}
                    >
                      <Trash2Icon aria-hidden />
                    </Button>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        )}

        {canManage ? (
          <div className="space-y-2 border-t pt-4">
            <div className="flex gap-2">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={editingId ? "Nama baru" : "Nama varian"}
                aria-label="Nama varian"
                aria-invalid={!!error}
                aria-describedby="variant-error"
                onKeyDown={(e) => {
                  if (e.key === "Enter") void save();
                }}
              />
              <Button onClick={() => void save()} disabled={busy}>
                {editingId ? null : <PlusIcon aria-hidden />}
                {editingId ? "Simpan" : "Tambah"}
              </Button>
            </div>
            <FieldError id="variant-error">{error ?? undefined}</FieldError>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

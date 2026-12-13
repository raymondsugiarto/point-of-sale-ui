"use client";

import * as React from "react";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { itemApi, type ItemCategoryOutput } from "@/lib/item-api";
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

interface CategoriesDialogProps {
  categories: ItemCategoryOutput[];
  canManage: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after any change so the page reloads its category list. */
  onChanged: () => void;
}

/** Item categories: list, add, rename and delete (a category that still has items cannot be deleted). */
export function CategoriesDialog({
  categories,
  canManage,
  open,
  onOpenChange,
  onChanged,
}: CategoriesDialogProps) {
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
      if (editingId) await itemApi.updateCategory(editingId, { name: value });
      else await itemApi.createCategory({ name: value });
      toast.success(editingId ? "Kategori disimpan" : "Kategori ditambahkan");
      setName("");
      setEditingId(null);
      onChanged();
    } catch (err) {
      setError(errorMessage(err, "Tidak dapat menyimpan kategori."));
    } finally {
      setBusy(false);
    }
  }

  async function remove(c: ItemCategoryOutput) {
    try {
      toast.success(await itemApi.removeCategory(c.id));
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err, "Tidak dapat menghapus kategori."));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Kategori item</DialogTitle>
          <DialogDescription>
            Kelompokkan item, misalnya Kopi, Non-kopi, atau Makanan.
          </DialogDescription>
        </DialogHeader>

        {categories.length === 0 ? (
          <p className="rounded-md border border-dashed py-6 text-center text-sm text-muted-foreground">
            Belum ada kategori.
          </p>
        ) : (
          <ul className="divide-y rounded-md border">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center gap-2 px-3 py-2">
                <span className="min-w-0 flex-1 truncate">{c.name}</span>
                {canManage ? (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Ubah ${c.name}`}
                      onClick={() => {
                        setEditingId(c.id);
                        setName(c.name);
                        setError(null);
                      }}
                    >
                      <PencilIcon aria-hidden />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Hapus ${c.name}`}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => void remove(c)}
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
                placeholder={editingId ? "Nama baru" : "Nama kategori"}
                aria-label="Nama kategori"
                aria-invalid={!!error}
                aria-describedby="category-error"
                onKeyDown={(e) => {
                  if (e.key === "Enter") void save();
                }}
              />
              <Button onClick={() => void save()} disabled={busy}>
                {editingId ? null : <PlusIcon aria-hidden />}
                {editingId ? "Simpan" : "Tambah"}
              </Button>
            </div>
            <FieldError id="category-error">{error ?? undefined}</FieldError>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

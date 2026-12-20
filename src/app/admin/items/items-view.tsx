"use client";

import * as React from "react";
import {
  ChevronLeftIcon,
  ArrowUpDownIcon,
  ChevronRightIcon,
  LayersIcon,
  PlusIcon,
  SearchIcon,
  TagsIcon,
} from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { itemApi, type ItemCategoryOutput, type ItemOutput } from "@/lib/item-api";
import { variantApi, type VariantOutput } from "@/lib/variant-api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CategoriesDialog } from "./categories-dialog";
import { ConfirmDeleteDialog } from "./confirm-delete-dialog";
import { ItemFormDialog } from "./item-form-dialog";
import { ReorderItemsDialog } from "./reorder-items-dialog";
import { ItemsTable, type ListState } from "./items-table";
import { VariantsDialog } from "./variants-dialog";

const PAGE_SIZE = 10;

export function ItemsView() {
  const { can } = useAuth();
  const canManage = can("item.manage");
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);
  const [state, setState] = React.useState<ListState>({ kind: "loading" });
  const [categories, setCategories] = React.useState<ItemCategoryOutput[]>([]);
  const [variants, setVariants] = React.useState<VariantOutput[]>([]);

  const [editing, setEditing] = React.useState<ItemOutput | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<ItemOutput | null>(null);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [categoriesOpen, setCategoriesOpen] = React.useState(false);
  const [variantsOpen, setVariantsOpen] = React.useState(false);
  const [reorderOpen, setReorderOpen] = React.useState(false);

  // A new search starts from page 1.
  React.useEffect(() => setPage(1), [debouncedSearch]);

  // Abort the previous request so a slow old response can't overwrite a newer one.
  const abortRef = React.useRef<AbortController | null>(null);
  const fetchList = React.useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setState((prev) => (prev.kind === "ok" ? prev : { kind: "loading" }));
    try {
      const out = await itemApi.list(
        { page, page_size: PAGE_SIZE, search: debouncedSearch },
        ctrl.signal,
      );
      if (ctrl.signal.aborted) return;
      setState({ kind: "ok", items: out.items, pagination: out.pagination });
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat item.") });
    }
  }, [page, debouncedSearch]);

  const fetchCategories = React.useCallback(async () => {
    try {
      setCategories((await itemApi.listCategories({ page_size: 100 })).items);
    } catch {
      setCategories([]); // the item list shows its own error; categories only feed the form
    }
  }, []);

  const fetchVariants = React.useCallback(async () => {
    try {
      setVariants((await variantApi.list({ page_size: 100 })).items);
    } catch {
      setVariants([]); // the item list shows its own error; variants only feed the form
    }
  }, []);

  React.useEffect(() => {
    void fetchList();
    return () => abortRef.current?.abort();
  }, [fetchList]);

  React.useEffect(() => {
    void fetchVariants();
  }, [fetchVariants]);

  React.useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  function openForm(item: ItemOutput | null) {
    setEditing(item);
    setFormOpen(true);
  }

  async function doDelete() {
    if (!deleting) return;
    try {
      toast.success(await itemApi.remove(deleting.id));
      // Step back a page if we just deleted the last row on it.
      if (state.kind === "ok" && state.items.length === 1 && page > 1) setPage(page - 1);
      else void fetchList();
    } catch (err) {
      toast.error(errorMessage(err, "Tidak dapat menghapus item."));
    }
  }

  const pagination = state.kind === "ok" ? state.pagination : null;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Item</h1>
        <p className="text-sm text-muted-foreground">Menu yang dijual, harga, dan komisi driver.</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Daftar item</CardTitle>
            <CardDescription>
              {pagination ? `${pagination.total_items} item` : "Cari nama atau kode"}
            </CardDescription>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setCategoriesOpen(true)}>
              <TagsIcon aria-hidden />
              Kategori
            </Button>
            <Button variant="outline" onClick={() => setVariantsOpen(true)}>
              <LayersIcon aria-hidden />
              Varian
            </Button>
            {canManage ? (
              <Button variant="outline" onClick={() => setReorderOpen(true)}>
                <ArrowUpDownIcon aria-hidden />
                Atur urutan
              </Button>
            ) : null}
            {canManage ? (
              <Button onClick={() => openForm(null)}>
                <PlusIcon aria-hidden />
                Tambah item
              </Button>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-sm">
            <Input
              startAdornment={<SearchIcon aria-hidden />}
              placeholder="Cari nama atau kode…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari item"
            />
          </div>

          <ItemsTable
            state={state}
            canManage={canManage}
            onEdit={openForm}
            onDelete={(it) => {
              setDeleting(it);
              setDeleteOpen(true);
            }}
          />

          {pagination && pagination.total_pages > 1 ? (
            <div className="flex items-center justify-between gap-4 pt-2">
              <p className="text-sm text-muted-foreground">
                Halaman {pagination.page} dari {pagination.total_pages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={pagination.page <= 1}
                >
                  <ChevronLeftIcon aria-hidden />
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={pagination.page >= pagination.total_pages}
                >
                  Berikutnya
                  <ChevronRightIcon aria-hidden />
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <ItemFormDialog
        item={editing}
        categories={categories}
        variants={variants}
        open={formOpen}
        onOpenChange={setFormOpen}
        onSaved={() => void fetchList()}
      />
      <CategoriesDialog
        categories={categories}
        canManage={canManage}
        open={categoriesOpen}
        onOpenChange={setCategoriesOpen}
        onChanged={() => {
          void fetchCategories();
          void fetchList();
        }}
      />
      <VariantsDialog
        variants={variants}
        canManage={canManage}
        open={variantsOpen}
        onOpenChange={setVariantsOpen}
        onChanged={() => {
          void fetchVariants();
          void fetchList();
        }}
      />
      <ReorderItemsDialog
        open={reorderOpen}
        onOpenChange={setReorderOpen}
        onSaved={() => void fetchList()}
      />
      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        name={deleting?.name ?? ""}
        onConfirm={doDelete}
      />
    </div>
  );
}

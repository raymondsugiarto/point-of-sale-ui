"use client";

import { PackageIcon, PencilIcon, Trash2Icon } from "lucide-react";
import type { PaginationOutput } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { ItemOutput } from "@/lib/item-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// One state value per list: every list shows loading, empty and error states.
export type ListState =
  | { kind: "loading" }
  | { kind: "ok"; items: ItemOutput[]; pagination: PaginationOutput }
  | { kind: "error"; message: string };

interface ItemsTableProps {
  state: ListState;
  canManage: boolean;
  onEdit: (item: ItemOutput) => void;
  onDelete: (item: ItemOutput) => void;
}

export function ItemsTable({ state, canManage, onEdit, onDelete }: ItemsTableProps) {
  if (state.kind === "loading") {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div
        role="alert"
        className="rounded-md bg-destructive/10 px-4 py-6 text-center text-sm text-destructive"
      >
        {state.message}
      </div>
    );
  }
  if (state.items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-accent">
          <PackageIcon className="size-6 text-primary" aria-hidden />
        </span>
        <div>
          <p className="font-semibold">Belum ada item</p>
          <p className="text-sm text-muted-foreground">Klik “Tambah item” untuk mulai.</p>
        </div>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Item</TableHead>
          <TableHead>Kategori</TableHead>
          <TableHead className="text-right">Harga jual</TableHead>
          <TableHead className="text-right">Komisi</TableHead>
          <TableHead>Status</TableHead>
          {canManage ? <TableHead className="w-px text-right">Aksi</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {state.items.map((it) => (
          <TableRow key={it.id}>
            <TableCell>
              <div className="font-medium">{it.name}</div>
              {it.code ? (
                <div className="font-mono text-xs text-muted-foreground">{it.code}</div>
              ) : null}
              {it.variants.length > 0 ? (
                <div className="mt-1 flex flex-wrap gap-1">
                  {it.variants.map((v) => (
                    <Badge key={v.id} variant={v.is_active ? "outline" : "secondary"}>
                      {v.name}
                      {v.extra_price > 0 ? ` +${formatRupiah(v.extra_price)}` : ""}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </TableCell>
            <TableCell className="text-muted-foreground">{it.category_name || "—"}</TableCell>
            <TableCell className="text-right tabular-nums">{formatRupiah(it.price)}</TableCell>
            <TableCell className="text-right text-muted-foreground tabular-nums">
              {formatRupiah(it.commission)}
            </TableCell>
            <TableCell>
              <Badge variant={it.is_active ? "success" : "secondary"}>
                {it.is_active ? "Dijual" : "Nonaktif"}
              </Badge>
            </TableCell>
            {canManage ? (
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Ubah ${it.name}`}
                    onClick={() => onEdit(it)}
                  >
                    <PencilIcon aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Hapus ${it.name}`}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => onDelete(it)}
                  >
                    <Trash2Icon aria-hidden />
                  </Button>
                </div>
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

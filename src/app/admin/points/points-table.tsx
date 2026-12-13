"use client";

import { StarIcon } from "lucide-react";
import type { PaginationOutput } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import type { ItemOutput } from "@/lib/item-api";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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

interface PointsTableProps {
  state: ListState;
  canManage: boolean;
  /** Points typed per item id (digits only); an item not in it shows its saved value. */
  edits: Record<string, string>;
  onEdit: (id: string, value: string) => void;
}

/** Every item with the points one unit earns a customer; the column is editable. */
export function PointsTable({ state, canManage, edits, onEdit }: PointsTableProps) {
  if (state.kind === "loading") {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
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
          <StarIcon className="size-6 text-primary" aria-hidden />
        </span>
        <p className="font-semibold">Belum ada item</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Item</TableHead>
          <TableHead className="text-right">Harga jual</TableHead>
          <TableHead className="w-40 text-right">Poin per item</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {state.items.map((it) => {
          const typed = edits[it.id];
          const changed = typed !== undefined && typed !== String(it.points_earned);
          return (
            <TableRow key={it.id}>
              <TableCell>
                <div className="font-medium">{it.name}</div>
                <div className="text-xs text-muted-foreground">
                  {it.category_name || "Tanpa kategori"}
                  {!it.is_active ? " · nonaktif" : ""}
                </div>
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatRupiah(it.price)}</TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-2">
                  {changed ? <Badge variant="info">Diubah</Badge> : null}
                  {canManage ? (
                    <Input
                      inputMode="numeric"
                      aria-label={`Poin per item ${it.name}`}
                      className="w-24 text-right text-base sm:text-sm"
                      value={typed ?? String(it.points_earned)}
                      onChange={(e) => onEdit(it.id, e.target.value.replace(/\D/g, ""))}
                    />
                  ) : (
                    <span className="font-semibold tabular-nums">{it.points_earned}</span>
                  )}
                </div>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

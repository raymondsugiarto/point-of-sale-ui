"use client";

import { GiftIcon, PencilIcon, TrashIcon } from "lucide-react";
import type { PaginationOutput } from "@/lib/api";
import type { RewardOutput } from "@/lib/reward-api";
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
  | { kind: "ok"; items: RewardOutput[]; pagination: PaginationOutput }
  | { kind: "error"; message: string };

interface RewardsTableProps {
  state: ListState;
  canManage: boolean;
  onEdit: (r: RewardOutput) => void;
  onDelete: (r: RewardOutput) => void;
}

export function RewardsTable({ state, canManage, onEdit, onDelete }: RewardsTableProps) {
  if (state.kind === "loading") {
    return (
      <div className="space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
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
          <GiftIcon className="size-6 text-primary" aria-hidden />
        </span>
        <div>
          <p className="font-semibold">Belum ada reward</p>
          <p className="text-sm text-muted-foreground">Klik “Tambah reward” untuk mulai.</p>
        </div>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Reward</TableHead>
          <TableHead className="text-right">Poin</TableHead>
          <TableHead className="text-right">Stok</TableHead>
          <TableHead>Status</TableHead>
          {canManage ? <TableHead className="w-px text-right">Aksi</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {state.items.map((r) => (
          <TableRow key={r.id}>
            <TableCell>
              <div className="font-medium">{r.name}</div>
              <div className="text-xs text-muted-foreground">
                {r.item_name ? `${r.item_qty}× ${r.item_name}` : r.description || "—"}
              </div>
            </TableCell>
            <TableCell className="text-right font-semibold tabular-nums">
              {r.points_cost.toLocaleString("id-ID")}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {r.stock === null ? "Tak terbatas" : r.stock}
            </TableCell>
            <TableCell>
              <Badge variant={r.is_active ? "success" : "secondary"}>
                {r.is_active ? "Aktif" : "Nonaktif"}
              </Badge>
            </TableCell>
            {canManage ? (
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Ubah ${r.name}`}
                    onClick={() => onEdit(r)}
                  >
                    <PencilIcon aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Hapus ${r.name}`}
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => onDelete(r)}
                  >
                    <TrashIcon aria-hidden />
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

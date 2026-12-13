"use client";

import { EyeIcon, TruckIcon } from "lucide-react";
import type { PaginationOutput } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import type { StockSessionOutput } from "@/lib/stock-session-api";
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
  | { kind: "ok"; items: StockSessionOutput[]; pagination: PaginationOutput }
  | { kind: "error"; message: string };

interface SessionsTableProps {
  state: ListState;
  onOpen: (session: StockSessionOutput) => void;
}

export function SessionsTable({ state, onOpen }: SessionsTableProps) {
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
          <TruckIcon className="size-6 text-primary" aria-hidden />
        </span>
        <div>
          <p className="font-semibold">Belum ada sesi stok</p>
          <p className="text-sm text-muted-foreground">Driver memulai sesi lewat “Mulai shift”.</p>
        </div>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tanggal</TableHead>
          <TableHead>Driver</TableHead>
          <TableHead className="text-right">Dibawa</TableHead>
          <TableHead className="text-right">Kembali</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="w-px text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {state.items.map((s) => (
          <TableRow key={s.id}>
            <TableCell>
              <div className="font-medium">{formatDate(s.session_date)}</div>
              {s.opened_at ? (
                <div className="text-xs text-muted-foreground">
                  Mulai {formatDateTime(s.opened_at)}
                </div>
              ) : null}
            </TableCell>
            <TableCell>{s.driver_name || "—"}</TableCell>
            <TableCell className="text-right tabular-nums">{s.total_out_qty}</TableCell>
            <TableCell className="text-right tabular-nums">
              {s.status === "CLOSED" ? s.total_return_qty : "—"}
            </TableCell>
            <TableCell>
              <Badge variant={s.status === "OPEN" ? "info" : "secondary"}>
                {s.status === "OPEN" ? "Berjalan" : "Selesai"}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex justify-end">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Lihat sesi ${formatDate(s.session_date)}`}
                  onClick={() => onOpen(s)}
                >
                  <EyeIcon aria-hidden />
                </Button>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

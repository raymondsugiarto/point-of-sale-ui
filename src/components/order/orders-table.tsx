"use client";

import { ReceiptTextIcon } from "lucide-react";
import type { PaginationOutput } from "@/lib/api";
import { formatDateTime, formatRupiah } from "@/lib/format";
import type { OrderOutput } from "@/lib/order-api";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ORDER_SOURCE, ORDER_STATUS } from "./order-labels";

// One state value per list: every list shows loading, empty and error states.
export type OrderListState =
  | { kind: "loading" }
  | { kind: "ok"; items: OrderOutput[]; pagination: PaginationOutput }
  | { kind: "error"; message: string };

interface OrdersTableProps {
  state: OrderListState;
  /** Show the customer column (hide it where every row is the same customer). */
  showCustomer?: boolean;
  onOpen: (order: OrderOutput) => void;
}

/** Transactions, newest first; a row opens the order's lines. */
export function OrdersTable({ state, showCustomer = true, onOpen }: OrdersTableProps) {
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
          <ReceiptTextIcon className="size-6 text-primary" aria-hidden />
        </span>
        <p className="font-semibold">Belum ada transaksi</p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pesanan</TableHead>
          {showCustomer ? <TableHead>Pelanggan</TableHead> : null}
          <TableHead>Driver</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {state.items.map((o) => (
          <TableRow
            key={o.id}
            tabIndex={0}
            className="cursor-pointer"
            onClick={() => onOpen(o)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onOpen(o);
            }}
          >
            <TableCell>
              <div className="font-mono text-xs font-medium">{o.code}</div>
              <div className="text-xs text-muted-foreground">
                {o.ordered_at ? formatDateTime(o.ordered_at) : ""} ·{" "}
                {ORDER_SOURCE[o.source] ?? o.source}
              </div>
            </TableCell>
            {showCustomer ? (
              <TableCell>
                {o.customer_name ? (
                  <>
                    <div>{o.customer_name}</div>
                    <div className="text-xs text-muted-foreground">{o.customer_phone}</div>
                  </>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </TableCell>
            ) : null}
            <TableCell className="text-muted-foreground">{o.driver_name || "—"}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatRupiah(o.total_amount)}
              <div className="text-xs text-muted-foreground">{o.total_qty} pcs</div>
            </TableCell>
            <TableCell>
              <Badge variant={o.status === "COMPLETED" ? "success" : "info"}>
                {ORDER_STATUS[o.status] ?? o.status}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

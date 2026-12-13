"use client";

import { StarIcon, UsersRoundIcon } from "lucide-react";
import type { PaginationOutput } from "@/lib/api";
import type { CustomerDetailOutput } from "@/lib/customer-admin-api";
import { formatDate, formatRupiah } from "@/lib/format";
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
  | { kind: "ok"; items: CustomerDetailOutput[]; pagination: PaginationOutput }
  | { kind: "error"; message: string };

interface CustomersTableProps {
  state: ListState;
  onOpen: (customer: CustomerDetailOutput) => void;
}

/** Registered customers with their points; a row opens their transactions. */
export function CustomersTable({ state, onOpen }: CustomersTableProps) {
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
          <UsersRoundIcon className="size-6 text-primary" aria-hidden />
        </span>
        <div>
          <p className="font-semibold">Belum ada pelanggan</p>
          <p className="text-sm text-muted-foreground">
            Pelanggan muncul setelah mendaftar lewat QR driver.
          </p>
        </div>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Pelanggan</TableHead>
          <TableHead className="text-right">Poin</TableHead>
          <TableHead className="text-right">Transaksi</TableHead>
          <TableHead className="text-right">Total belanja</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {state.items.map((c) => (
          <TableRow
            key={c.id}
            tabIndex={0}
            className="cursor-pointer"
            onClick={() => onOpen(c)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onOpen(c);
            }}
          >
            <TableCell>
              <div className="font-medium">{c.full_name}</div>
              <div className="text-xs text-muted-foreground">
                {c.phone_number}
                {c.created_at ? ` · daftar ${formatDate(c.created_at)}` : ""}
              </div>
            </TableCell>
            <TableCell className="text-right">
              <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                <StarIcon className="size-3.5 text-primary" aria-hidden />
                {c.points_balance.toLocaleString("id-ID")}
              </span>
            </TableCell>
            <TableCell className="text-right tabular-nums">{c.orders_count}</TableCell>
            <TableCell className="text-right tabular-nums">{formatRupiah(c.total_spent)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

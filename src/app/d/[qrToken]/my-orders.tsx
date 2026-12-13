"use client";

import * as React from "react";
import { errorMessage } from "@/lib/api";
import { customerApi } from "@/lib/customer-api";
import { formatDateTime, formatRupiah } from "@/lib/format";
import type { OrderOutput } from "@/lib/order-api";
import { Badge } from "@/components/ui/badge";

const STATUS: Record<string, string> = {
  PENDING: "Menunggu",
  COMPLETED: "Selesai",
};

interface MyOrdersProps {
  /** Changes when an order was placed, to reload the list. */
  version: number;
}

/** The customer's latest orders. */
export function MyOrders({ version }: MyOrdersProps) {
  const [orders, setOrders] = React.useState<OrderOutput[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const ctrl = new AbortController();
    customerApi
      .orders({ page_size: 5 }, ctrl.signal)
      .then((out) => {
        setOrders(out.items);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(errorMessage(err, "Tidak dapat memuat pesanan."));
      });
    return () => ctrl.abort();
  }, [version]);

  if (error) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {error}
      </p>
    );
  }
  if (!orders || orders.length === 0) return null;

  return (
    <section aria-labelledby="my-orders-title" className="space-y-2">
      <h2 id="my-orders-title" className="font-semibold">
        Pesanan saya
      </h2>
      <ul className="space-y-2">
        {orders.map((o) => (
          <li key={o.id} className="space-y-1 rounded-lg border bg-card p-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs text-muted-foreground">{o.code}</span>
              <Badge variant={o.status === "COMPLETED" ? "success" : "info"}>
                {STATUS[o.status] ?? o.status}
              </Badge>
            </div>
            <p>
              {o.items
                .map(
                  (it) =>
                    `${it.qty}× ${it.item_name}${it.variant_name ? ` ${it.variant_name}` : ""}`,
                )
                .join(", ")}
            </p>
            <p className="flex justify-between text-muted-foreground">
              <span>{o.ordered_at ? formatDateTime(o.ordered_at) : ""}</span>
              <span className="tabular-nums">{formatRupiah(o.total_amount)}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

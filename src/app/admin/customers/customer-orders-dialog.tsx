"use client";

import * as React from "react";
import { StarIcon } from "lucide-react";
import { errorMessage } from "@/lib/api";
import type { CustomerDetailOutput } from "@/lib/customer-admin-api";
import { formatRupiah } from "@/lib/format";
import { orderApi, type OrderOutput } from "@/lib/order-api";
import { OrderDetailDialog } from "@/components/order/order-detail-dialog";
import { OrdersTable, type OrderListState } from "@/components/order/orders-table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CustomerOrdersDialogProps {
  customer: CustomerDetailOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** One customer: their points and every transaction they made. */
export function CustomerOrdersDialog({ customer, open, onOpenChange }: CustomerOrdersDialogProps) {
  const id = customer?.id;
  const [state, setState] = React.useState<OrderListState>({ kind: "loading" });
  const [detail, setDetail] = React.useState<OrderOutput | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);

  React.useEffect(() => {
    if (!open || !id) return;
    setState({ kind: "loading" });
    const ctrl = new AbortController();
    orderApi
      .list({ customer_id: id, page_size: 50 }, ctrl.signal)
      .then((out) => setState({ kind: "ok", items: out.items, pagination: out.pagination }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) {
          setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat transaksi.") });
        }
      });
    return () => ctrl.abort();
  }, [open, id]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{customer?.full_name}</DialogTitle>
            <DialogDescription>
              {customer?.phone_number}
              {customer
                ? ` · ${formatRupiah(customer.total_spent)} dari ${customer.orders_count} transaksi`
                : ""}
            </DialogDescription>
          </DialogHeader>
          {customer ? (
            <p className="flex items-center gap-2 rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground">
              <StarIcon className="size-4" aria-hidden />
              <span className="font-semibold tabular-nums">
                {customer.points_balance.toLocaleString("id-ID")}
              </span>{" "}
              poin
            </p>
          ) : null}
          <OrdersTable
            state={state}
            showCustomer={false}
            onOpen={(o) => {
              setDetail(o);
              setDetailOpen(true);
            }}
          />
        </DialogContent>
      </Dialog>
      <OrderDetailDialog order={detail} open={detailOpen} onOpenChange={setDetailOpen} />
    </>
  );
}

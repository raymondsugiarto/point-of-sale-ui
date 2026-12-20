"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { errorMessage } from "@/lib/api";
import { cartLines, cartTotal, type Cart } from "@/lib/cart";
import { formatRupiah } from "@/lib/format";
import { itemApi, type ItemOutput } from "@/lib/item-api";
import { orderApi, type PaymentMethod } from "@/lib/order-api";
import { stockSessionApi, type StockSessionOutput } from "@/lib/stock-session-api";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CartPanel } from "./cart-panel";
import { ItemGrid } from "./item-grid";

type Load =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ok"; items: ItemOutput[]; session: StockSessionOutput | null };

/** Cashier: pick items, choose a payment method and record a walk-in order. */
export function CashierView() {
  const { can } = useAuth();
  const manageAll = can("order.manage_all");
  const [load, setLoad] = React.useState<Load>({ kind: "loading" });
  const [search, setSearch] = React.useState("");
  const [cart, setCart] = React.useState<Cart>({});
  const [payment, setPayment] = React.useState<PaymentMethod>("CASH");
  const [notes, setNotes] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const fetchData = React.useCallback(async (signal?: AbortSignal) => {
    setLoad({ kind: "loading" });
    try {
      const [items, sessions] = await Promise.all([
        itemApi.list({ is_active: true, page_size: 100 }, signal),
        stockSessionApi.list({ status: "OPEN", page_size: 1 }, signal),
      ]);
      if (signal?.aborted) return;
      setLoad({ kind: "ok", items: items.items, session: sessions.items[0] ?? null });
    } catch (err) {
      if (signal?.aborted) return;
      setLoad({ kind: "error", message: errorMessage(err, "Tidak dapat memuat item.") });
    }
  }, []);

  React.useEffect(() => {
    const ctrl = new AbortController();
    void fetchData(ctrl.signal);
    return () => ctrl.abort();
  }, [fetchData]);

  const items = React.useMemo(() => (load.kind === "ok" ? load.items : []), [load]);
  const session = load.kind === "ok" ? load.session : null;
  const total = cartTotal(cart, items);
  const visible = items.filter((it) => it.name.toLowerCase().includes(search.trim().toLowerCase()));

  async function submit() {
    setSubmitting(true);
    try {
      const order = await orderApi.create({
        stock_session_id: manageAll ? session?.id : undefined,
        payment_method: payment,
        notes: notes.trim() || undefined,
        items: cartLines(cart),
      });
      toast.success(`Pesanan ${order.code} dibuat`, {
        description: formatRupiah(order.total_amount),
      });
      setCart({});
      setNotes("");
    } catch (err) {
      toast.error(errorMessage(err, "Tidak dapat membuat pesanan."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Kasir</h1>
        <p className="text-sm text-muted-foreground">
          Pilih item, tentukan metode pembayaran, lalu buat pesanan.
        </p>
      </div>

      {load.kind === "loading" ? (
        <Skeleton className="h-64 w-full" />
      ) : load.kind === "error" ? (
        <div role="alert" className="space-y-2 text-sm text-destructive">
          <p>{load.message}</p>
          <button
            type="button"
            className={buttonVariants({ variant: "outline", size: "sm" })}
            onClick={() => void fetchData()}
          >
            Coba lagi
          </button>
        </div>
      ) : (
        <>
          {!session ? (
            <div role="status" className="rounded-lg border bg-card p-3 text-sm">
              Belum ada sesi stok yang terbuka, jadi pesanan belum bisa dibuat.{" "}
              <Link href="/admin/stock-sessions" className="font-medium text-primary underline">
                Mulai sesi stok
              </Link>
            </div>
          ) : null}
          <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
            <div className="space-y-4">
              <Input
                type="search"
                aria-label="Cari item"
                placeholder="Cari item..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {visible.length === 0 ? (
                <p className="text-sm text-muted-foreground">Item tidak ditemukan.</p>
              ) : (
                <ItemGrid items={visible} cart={cart} onCart={setCart} />
              )}
            </div>
            <CartPanel
              items={items}
              cart={cart}
              onCart={setCart}
              payment={payment}
              onPayment={setPayment}
              notes={notes}
              onNotes={setNotes}
              total={total.amount}
              canSubmit={total.qty > 0 && !!session}
              submitting={submitting}
              onSubmit={() => void submit()}
            />
          </div>
        </>
      )}
    </div>
  );
}

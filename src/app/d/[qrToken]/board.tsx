"use client";

import * as React from "react";
import { LogOutIcon, ShoppingBagIcon, StarIcon } from "lucide-react";
import { errorMessage } from "@/lib/api";
import { cartTotal, type Cart } from "@/lib/cart";
import {
  customerApi,
  type CatalogueItemOutput,
  type CustomerOutput,
  type CustomerRewardOutput,
  type DriverInfoOutput,
} from "@/lib/customer-api";
import { formatRupiah } from "@/lib/format";
import { KasirBijakLogo } from "@/components/brand/kasirbijak-logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ItemList } from "./item-list";
import { MyOrders } from "./my-orders";
import { OrderDialog } from "./order-dialog";
import { RedeemDialog } from "./redeem-dialog";
import { RewardList } from "./reward-list";

interface BoardProps {
  qrToken: string;
  driver: DriverInfoOutput;
  customer: CustomerOutput;
  /** Called with the customer reloaded after an order, so the points stay current. */
  onCustomer: (customer: CustomerOutput) => void;
  onSignOut: () => void;
}

/** The signed-in customer's board: their points, what can be ordered, and their latest orders. */
export function Board({ qrToken, driver, customer, onCustomer, onSignOut }: BoardProps) {
  const [items, setItems] = React.useState<CatalogueItemOutput[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [cart, setCart] = React.useState<Cart>({});
  const [orderOpen, setOrderOpen] = React.useState(false);
  const [placed, setPlaced] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(0);
  const [rewards, setRewards] = React.useState<CustomerRewardOutput[]>([]);
  const [redeeming, setRedeeming] = React.useState<CustomerRewardOutput | null>(null);
  const [redeemOpen, setRedeemOpen] = React.useState(false);

  React.useEffect(() => {
    const ctrl = new AbortController();
    customerApi
      .items(ctrl.signal)
      .then(setItems)
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(errorMessage(err, "Tidak dapat memuat menu."));
      });
    return () => ctrl.abort();
  }, []);

  // Rewards are a bonus on the board: if they cannot load, the menu still works.
  const loadRewards = React.useCallback(async () => {
    try {
      setRewards(await customerApi.rewards());
    } catch {
      setRewards([]);
    }
  }, []);

  React.useEffect(() => {
    void loadRewards();
  }, [loadRewards]);

  const total = items ? cartTotal(cart, items) : { qty: 0, amount: 0 };

  return (
    <div className="flex min-h-screen flex-col gap-5 p-4 pb-28">
      <header className="flex items-center justify-between gap-2">
        <KasirBijakLogo name={driver.organization_name} />
        <Button variant="ghost" size="sm" onClick={onSignOut} aria-label="Keluar">
          <LogOutIcon aria-hidden />
          Keluar
        </Button>
      </header>

      <section aria-label="Poin saya" className="rounded-xl bg-primary p-5 text-primary-foreground">
        <p className="text-sm opacity-90">Halo, {customer.full_name}</p>
        <p className="mt-3 flex items-center gap-2 text-sm opacity-90">
          <StarIcon className="size-4" aria-hidden />
          Poin saya
        </p>
        <p className="font-heading text-4xl font-bold tabular-nums">
          {customer.points_balance.toLocaleString("id-ID")}
        </p>
      </section>

      {placed ? (
        <div role="status" className="rounded-lg bg-accent p-4 text-sm text-accent-foreground">
          <p className="font-semibold">Pesanan {placed} terkirim.</p>
          <p>Siapkan pembayaran dan ambil pesanan Anda dari {driver.driver_name}.</p>
        </div>
      ) : null}

      <section aria-labelledby="menu-title" className="space-y-3">
        <h2 id="menu-title" className="font-semibold">
          Menu dari {driver.driver_name}
        </h2>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : items === null ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : items.length === 0 ? (
          <p className="rounded-md border border-dashed py-8 text-center text-sm text-muted-foreground">
            Belum ada menu yang bisa dipesan.
          </p>
        ) : (
          <ItemList items={items} cart={cart} onCart={setCart} />
        )}
      </section>

      {rewards.length > 0 ? (
        <section aria-labelledby="rewards-title" className="space-y-3">
          <h2 id="rewards-title" className="font-semibold">
            Tukar poin
          </h2>
          <RewardList
            rewards={rewards}
            points={customer.points_balance}
            onRedeem={(r) => {
              setRedeeming(r);
              setRedeemOpen(true);
            }}
          />
        </section>
      ) : null}

      <MyOrders version={version} />

      <RedeemDialog
        reward={redeeming}
        open={redeemOpen}
        onOpenChange={setRedeemOpen}
        onRedeemed={(red) => {
          if (red.balance_after !== null) {
            onCustomer({ ...customer, points_balance: red.balance_after });
          }
          void loadRewards();
        }}
      />

      {total.qty > 0 && items ? (
        <div className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-md border-t bg-background p-4">
          <Button className="min-h-12 w-full justify-between" onClick={() => setOrderOpen(true)}>
            <span className="flex items-center gap-2">
              <ShoppingBagIcon aria-hidden />
              Pesan ({total.qty})
            </span>
            <span className="tabular-nums">{formatRupiah(total.amount)}</span>
          </Button>
        </div>
      ) : null}

      {items ? (
        <OrderDialog
          qrToken={qrToken}
          driverName={driver.driver_name}
          items={items}
          cart={cart}
          open={orderOpen}
          onOpenChange={setOrderOpen}
          onPlaced={(code) => {
            setPlaced(code);
            setCart({});
            setVersion((v) => v + 1);
            void customerApi
              .me()
              .then(onCustomer)
              .catch(() => undefined);
          }}
        />
      ) : null}
    </div>
  );
}

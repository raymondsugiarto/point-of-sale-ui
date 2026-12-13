"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import { cartKey, setQty, type Cart } from "@/lib/cart";
import { formatRupiah } from "@/lib/format";
import type { CatalogueItemOutput } from "@/lib/customer-api";
import { Button } from "@/components/ui/button";

interface StepperProps {
  label: string;
  qty: number;
  onChange: (qty: number) => void;
}

function Stepper({ label, qty, onChange }: StepperProps) {
  return (
    <div className="flex items-center gap-1">
      {qty > 0 ? (
        <>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11"
            aria-label={`Kurangi ${label}`}
            onClick={() => onChange(qty - 1)}
          >
            <MinusIcon aria-hidden />
          </Button>
          <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">
            {qty}
          </span>
        </>
      ) : null}
      <Button
        type="button"
        size="icon"
        className="size-11"
        aria-label={`Tambah ${label}`}
        onClick={() => onChange(qty + 1)}
      >
        <PlusIcon aria-hidden />
      </Button>
    </div>
  );
}

interface ItemListProps {
  items: CatalogueItemOutput[];
  cart: Cart;
  onCart: (cart: Cart) => void;
}

/** What can be ordered. An item with variants is ordered per variant; one without, as a single line. */
export function ItemList({ items, cart, onCart }: ItemListProps) {
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.id} className="space-y-2 rounded-lg border bg-card p-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-semibold">{it.name}</p>
            <p className="text-sm text-muted-foreground tabular-nums">{formatRupiah(it.price)}</p>
          </div>
          {it.points_earned > 0 ? (
            <p className="text-xs font-medium text-primary">+{it.points_earned} poin per item</p>
          ) : null}
          {it.variants.length === 0 ? (
            <div className="flex justify-end">
              <Stepper
                label={it.name}
                qty={cart[cartKey(it.id)] ?? 0}
                onChange={(q) => onCart(setQty(cart, cartKey(it.id), q))}
              />
            </div>
          ) : (
            <ul className="divide-y">
              {it.variants.map((v) => {
                const key = cartKey(it.id, v.id);
                return (
                  <li key={v.id} className="flex items-center justify-between gap-2 py-2">
                    <span className="text-sm">
                      {v.name}
                      {v.extra_price > 0 ? (
                        <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                          +{formatRupiah(v.extra_price)}
                        </span>
                      ) : null}
                    </span>
                    <Stepper
                      label={`${it.name} ${v.name}`}
                      qty={cart[key] ?? 0}
                      onChange={(q) => onCart(setQty(cart, key, q))}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

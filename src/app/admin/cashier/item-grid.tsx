"use client";

import { cartKey, setQty, type Cart } from "@/lib/cart";
import { formatRupiah } from "@/lib/format";
import type { ItemOutput } from "@/lib/item-api";

interface ItemGridProps {
  items: ItemOutput[];
  cart: Cart;
  onCart: (cart: Cart) => void;
}

const TILE =
  "flex min-h-16 w-full flex-col items-start gap-0.5 rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring";

/** Tap an item to add one; an item with variants lists one tile per variant. */
export function ItemGrid({ items, cart, onCart }: ItemGridProps) {
  const add = (key: string) => onCart(setQty(cart, key, (cart[key] ?? 0) + 1));

  return (
    <div className="space-y-4">
      {items.map((it) => {
        const variants = it.variants.filter((v) => v.is_active);
        return (
          <section key={it.id} aria-label={it.name} className="space-y-2">
            {variants.length > 0 ? (
              <>
                <h3 className="text-sm font-semibold">{it.name}</h3>
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {variants.map((v) => {
                    const key = cartKey(it.id, v.id);
                    return (
                      <li key={v.id}>
                        <button type="button" className={TILE} onClick={() => add(key)}>
                          <span className="text-sm font-medium">{v.name}</span>
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {formatRupiah(it.price + v.extra_price)}
                          </span>
                          {cart[key] ? (
                            <span className="text-xs font-medium text-primary">
                              Di keranjang: {cart[key]}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : (
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <li>
                  <button type="button" className={TILE} onClick={() => add(cartKey(it.id))}>
                    <span className="text-sm font-medium">{it.name}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {formatRupiah(it.price)}
                    </span>
                    {cart[cartKey(it.id)] ? (
                      <span className="text-xs font-medium text-primary">
                        Di keranjang: {cart[cartKey(it.id)]}
                      </span>
                    ) : null}
                  </button>
                </li>
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

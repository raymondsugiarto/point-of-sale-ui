import type { CatalogueItemOutput } from "@/lib/customer-api";
import type { OrderLineInput } from "@/lib/order-api";

/** Quantities by "<item id>|<variant id>" (the variant id is empty for an item without variants). */
export type Cart = Record<string, number>;

export function cartKey(itemId: string, variantId = ""): string {
  return `${itemId}|${variantId}`;
}

/** Sets a quantity (never below 0); a quantity of 0 removes the line. */
export function setQty(cart: Cart, key: string, qty: number): Cart {
  const next = { ...cart };
  if (qty <= 0) delete next[key];
  else next[key] = Math.min(qty, 99);
  return next;
}

/** The order lines of a cart. */
export function cartLines(cart: Cart): OrderLineInput[] {
  return Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([key, qty]) => {
      const [item_id = "", variant_id = ""] = key.split("|");
      return { item_id, variant_id: variant_id || undefined, qty };
    });
}

/** Units and rupiah of a cart; lines of items no longer in the catalogue count for nothing. */
export function cartTotal(
  cart: Cart,
  items: CatalogueItemOutput[],
): { qty: number; amount: number } {
  let qty = 0;
  let amount = 0;
  for (const line of cartLines(cart)) {
    const item = items.find((it) => it.id === line.item_id);
    if (!item) continue;
    const extra = item.variants.find((v) => v.id === line.variant_id)?.extra_price ?? 0;
    qty += line.qty;
    amount += line.qty * (item.price + extra);
  }
  return { qty, amount };
}

export interface CartRow {
  key: string;
  itemName: string;
  variantName: string;
  qty: number;
  unitPrice: number;
}

/** The cart lines with names and prices for display; lines of items no longer listed are skipped. */
export function cartRows(cart: Cart, items: CatalogueItemOutput[]): CartRow[] {
  const rows: CartRow[] = [];
  for (const [key, qty] of Object.entries(cart)) {
    if (qty <= 0) continue;
    const [itemId = "", variantId = ""] = key.split("|");
    const item = items.find((it) => it.id === itemId);
    if (!item) continue;
    const variant = item.variants.find((v) => v.id === variantId);
    rows.push({
      key,
      itemName: item.name,
      variantName: variant?.name ?? "",
      qty,
      unitPrice: item.price + (variant?.extra_price ?? 0),
    });
  }
  return rows;
}

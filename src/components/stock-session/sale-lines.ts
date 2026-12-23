import type { ItemOutput } from "@/lib/item-api";
import { sortItems } from "@/lib/item-sort";
import type { OrderLineInput } from "@/lib/order-api";

/** One sellable row in the sales table: either a plain item or an active variant of one. */
export interface SaleRow {
  /** "<item id>|<variant id>"; variant id is empty for an item without active variants. */
  key: string;
  itemId: string;
  variantId?: string;
  /** Label shown in the Item column (item name or variant label with surcharge). */
  label: string;
  /** Accessible name combining item and variant. */
  ariaLabel: string;
  /** Final unit price in whole rupiah, including the variant's extra_price. */
  unitPrice: number;
}

/** One item group for the sales table, ordered by the catalogue's manual sort_order. */
export interface SaleGroup {
  item: ItemOutput;
  hasVariants: boolean;
  rows: SaleRow[];
}

export function buildSaleGroups(items: ItemOutput[]): SaleGroup[] {
  const ordered = sortItems(items, "default", (it) => ({
    name: it.name,
    price: it.price,
    order: it.sort_order,
  }));
  return ordered.map((item) => {
    const active = item.variants.filter((v) => v.is_active);
    if (active.length === 0) {
      return {
        item,
        hasVariants: false,
        rows: [
          {
            key: `${item.id}|`,
            itemId: item.id,
            label: item.name,
            ariaLabel: item.name,
            unitPrice: item.price,
          },
        ],
      };
    }
    return {
      item,
      hasVariants: true,
      rows: active.map((v) => ({
        key: `${item.id}|${v.id}`,
        itemId: item.id,
        variantId: v.id,
        label: v.extra_price > 0 ? `${v.name} (+${v.extra_price.toLocaleString("id-ID")})` : v.name,
        ariaLabel: `${item.name} ${v.name}`,
        unitPrice: item.price + (v.extra_price ?? 0),
      })),
    };
  });
}

export function parseQty(raw: string | undefined): number {
  if (!raw) return 0;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function toOrderLines(
  groups: SaleGroup[],
  qtyByKey: Record<string, string>,
): OrderLineInput[] {
  const lines: OrderLineInput[] = [];
  for (const g of groups) {
    for (const r of g.rows) {
      const qty = parseQty(qtyByKey[r.key]);
      if (qty > 0) {
        lines.push({ item_id: r.itemId, variant_id: r.variantId, qty });
      }
    }
  }
  return lines;
}

export function sumSaleAmount(groups: SaleGroup[], qtyByKey: Record<string, string>): number {
  let total = 0;
  for (const g of groups) {
    for (const r of g.rows) {
      total += parseQty(qtyByKey[r.key]) * r.unitPrice;
    }
  }
  return total;
}

export function sumSaleQty(groups: SaleGroup[], qtyByKey: Record<string, string>): number {
  let total = 0;
  for (const g of groups) {
    for (const r of g.rows) {
      total += parseQty(qtyByKey[r.key]);
    }
  }
  return total;
}

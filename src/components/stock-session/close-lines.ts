import type { ItemVariantOutput } from "@/lib/item-api";
import type { OrderLineInput } from "@/lib/order-api";
import type { StockSessionItemOutput } from "@/lib/stock-session-api";

/** One thing the driver reports at closing: an item, or one variant of it. */
export interface CloseRow {
  /** "<item id>|<variant id>"; the variant id is empty for a plain item. */
  key: string;
  itemId: string;
  variantId: string;
  label: string;
  /** Already recorded as sold in this row. */
  recorded: number;
  /** Cannot be raised: sold earlier without a variant, in an item that now has variants. */
  fixed: boolean;
  /** Rupiah the item charges on top of its price for this variant. */
  extraPrice: number;
}

export interface CloseGroup {
  item: StockSessionItemOutput;
  rows: CloseRow[];
  /** Manual catalogue position from /items (1 = first); undefined when unavailable. */
  sortOrder?: number;
}

/**
 * Groups the session's carried items into rows. An item with active variants gets one row per
 * variant (plus rows for variants sold earlier that are no longer offered); any other item one row.
 */
export function closeGroups(
  items: StockSessionItemOutput[],
  offered: Record<string, ItemVariantOutput[]>,
  orders: Record<string, number> = {},
): CloseGroup[] {
  return items.map((item) => {
    const sortOrder = orders[item.item_id];
    const active = (offered[item.item_id] ?? []).filter((v) => v.is_active);
    const recorded = new Map(item.sold_variants.map((s) => [s.variant_id, s]));
    if (active.length === 0 && ![...recorded.keys()].some((id) => id !== "")) {
      return {
        item,
        sortOrder,
        rows: [row(item.item_id, "", "", item.sold_qty, false)],
      };
    }
    const rows = active.map((v) =>
      row(item.item_id, v.id, v.name, recorded.get(v.id)?.qty ?? 0, false, v.extra_price),
    );
    for (const s of item.sold_variants) {
      if (active.some((v) => v.id === s.variant_id)) continue;
      rows.push(row(item.item_id, s.variant_id, s.variant_name || "Tanpa varian", s.qty, true));
    }
    return { item, sortOrder, rows };
  });
}

function row(
  itemId: string,
  variantId: string,
  label: string,
  recorded: number,
  fixed: boolean,
  extraPrice = 0,
): CloseRow {
  return { key: `${itemId}|${variantId}`, itemId, variantId, label, recorded, fixed, extraPrice };
}

/** The total the driver reports for a row: what was typed, else what is already recorded. */
export function rowTotal(r: CloseRow, typed: Record<string, string>): number {
  const raw = typed[r.key];
  return raw === undefined || raw === "" ? r.recorded : Number.parseInt(raw, 10) || 0;
}

export interface ClosePlan {
  /** Why the numbers cannot be saved; the other fields are empty then. */
  error?: string;
  /** Sales not yet recorded, to be saved as one order. */
  extra: OrderLineInput[];
  /** What comes back per item: carried - sold. */
  returns: { item_id: string; return_qty: number }[];
}

/** Checks the typed totals and works out the order to save and what returns. */
export function planClose(groups: CloseGroup[], typed: Record<string, string>): ClosePlan {
  const extra: OrderLineInput[] = [];
  const returns: ClosePlan["returns"] = [];
  for (const { item, rows } of groups) {
    let sold = 0;
    for (const r of rows) {
      const total = rowTotal(r, typed);
      if (total < r.recorded) {
        return {
          error: "Jumlah terjual tidak boleh kurang dari penjualan yang sudah dicatat.",
          extra: [],
          returns: [],
        };
      }
      if (r.fixed && total > r.recorded) {
        return {
          error: `${item.item_name} ${r.label} tidak bisa ditambah.`,
          extra: [],
          returns: [],
        };
      }
      sold += total;
      if (total > r.recorded) {
        extra.push({
          item_id: r.itemId,
          variant_id: r.variantId || undefined,
          qty: total - r.recorded,
        });
      }
    }
    if (sold > item.out_qty) {
      return {
        error: `${item.item_name}: terjual tidak boleh melebihi yang dibawa.`,
        extra: [],
        returns: [],
      };
    }
    returns.push({ item_id: item.item_id, return_qty: item.out_qty - sold });
  }
  return { extra, returns };
}

/** The money the not-yet-recorded sales of a plan add up to, at the items' prices. */
export function extraAmount(groups: CloseGroup[], extra: OrderLineInput[]): number {
  let total = 0;
  for (const line of extra) {
    const group = groups.find((g) => g.item.item_id === line.item_id);
    const extra = group?.rows.find((r) => r.variantId === (line.variant_id ?? ""))?.extraPrice ?? 0;
    total += line.qty * ((group?.item.price ?? 0) + extra);
  }
  return total;
}

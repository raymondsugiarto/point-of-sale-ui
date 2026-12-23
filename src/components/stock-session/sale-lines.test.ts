import { describe, expect, it } from "vitest";
import type { ItemOutput } from "@/lib/item-api";
import { buildSaleGroups, sumSaleAmount, sumSaleQty, toOrderLines } from "./sale-lines";

function item(over: Partial<ItemOutput>): ItemOutput {
  return {
    id: "aren",
    category_id: "",
    category_name: "",
    parent_id: "",
    code: "",
    name: "Kopi Aren Blend",
    price: 8000,
    cost_price: 4000,
    commission: 1000,
    points_earned: 0,
    is_active: true,
    sort_order: 2,
    variants: [],
    created_at: null,
    updated_at: null,
    ...over,
  };
}

const aren = item({
  variants: [
    { id: "ori", name: "Original", is_active: true, extra_price: 0, commission: null },
    { id: "caramel", name: "Caramel", is_active: true, extra_price: 1000, commission: null },
    { id: "off", name: "Nonaktif", is_active: false, extra_price: 5000, commission: null },
  ],
});
const teh = item({ id: "teh", name: "Es Teh", price: 5000, sort_order: 1 });

describe("buildSaleGroups", () => {
  it("orders items by sort_order and splits active variants with extra_price", () => {
    const groups = buildSaleGroups([aren, teh]);
    expect(groups.map((g) => g.item.id)).toEqual(["teh", "aren"]);
    expect(groups[0]?.hasVariants).toBe(false);
    expect(groups[0]?.rows.map((r) => [r.key, r.unitPrice])).toEqual([["teh|", 5000]]);
    expect(groups[1]?.hasVariants).toBe(true);
    expect(groups[1]?.rows.map((r) => [r.key, r.unitPrice])).toEqual([
      ["aren|ori", 8000],
      ["aren|caramel", 9000],
    ]);
  });
});

describe("totals and order lines", () => {
  const groups = buildSaleGroups([aren, teh]);

  it("includes variant extra_price in preview totals", () => {
    const qris = { "aren|caramel": "10", "teh|": "2" };
    const cash = { "aren|ori": "5", "aren|caramel": "1" };
    expect(sumSaleAmount(groups, qris)).toBe(10 * 9000 + 2 * 5000);
    expect(sumSaleQty(groups, qris)).toBe(12);
    expect(sumSaleAmount(groups, cash)).toBe(5 * 8000 + 1 * 9000);
    expect(sumSaleQty(groups, cash)).toBe(6);
  });

  it("builds order payloads omitting zero/empty entries", () => {
    expect(toOrderLines(groups, { "aren|caramel": "3", "aren|ori": "0", "teh|": "" })).toEqual([
      { item_id: "aren", variant_id: "caramel", qty: 3 },
    ]);
  });
});

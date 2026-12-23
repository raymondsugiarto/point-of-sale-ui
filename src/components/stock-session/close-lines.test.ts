import { describe, expect, it } from "vitest";
import type { StockSessionItemOutput } from "@/lib/stock-session-api";
import { closeGroups, extraAmount, planClose } from "./close-lines";

function carried(over: Partial<StockSessionItemOutput>): StockSessionItemOutput {
  return {
    item_id: "matcha",
    item_name: "Matcha",
    out_qty: 30,
    return_qty: 0,
    sold_qty: 0,
    variance_qty: 0,
    sold_variants: [],
    price: 25000,
    cost_price: 10000,
    commission: 1000,
    ...over,
  };
}

const matcha = [
  { id: "straw", name: "Strawberry", is_active: true, extra_price: 3000, commission: null },
  { id: "caramel", name: "Caramel", is_active: true, extra_price: 0, commission: null },
  { id: "old", name: "Lama", is_active: false, extra_price: 0, commission: null },
];

describe("closeGroups", () => {
  it("makes one row per active variant, and one row for an item without variants", () => {
    const groups = closeGroups([carried({}), carried({ item_id: "latte", item_name: "Latte" })], {
      matcha,
    });
    expect(groups[0]?.rows.map((r) => r.label)).toEqual(["Strawberry", "Caramel"]);
    expect(groups[1]?.rows).toHaveLength(1);
    expect(groups[1]?.rows[0]?.variantId).toBe("");
  });

  it("attaches manual sortOrder from the item catalogue", () => {
    const groups = closeGroups(
      [carried({ item_id: "latte", item_name: "Latte" }), carried({})],
      { matcha },
      { matcha: 1, latte: 2 },
    );
    expect(groups.map((g) => [g.item.item_id, g.sortOrder])).toEqual([
      ["latte", 2],
      ["matcha", 1],
    ]);
  });

  it("keeps variants sold earlier that are no longer offered, as fixed rows", () => {
    const groups = closeGroups(
      [
        carried({
          sold_qty: 4,
          sold_variants: [
            { variant_id: "old", variant_name: "Lama", qty: 3 },
            { variant_id: "", variant_name: "", qty: 1 },
          ],
        }),
      ],
      { matcha },
    );
    const fixed = groups[0]?.rows.filter((r) => r.fixed) ?? [];
    expect(fixed.map((r) => [r.label, r.recorded])).toEqual([
      ["Lama", 3],
      ["Tanpa varian", 1],
    ]);
  });
});

describe("planClose", () => {
  const groups = closeGroups(
    [
      carried({
        sold_qty: 5,
        sold_variants: [{ variant_id: "straw", variant_name: "Strawberry", qty: 5 }],
      }),
    ],
    { matcha },
  );

  it("turns the new totals into one order and the rest into the return", () => {
    const plan = planClose(groups, { "matcha|straw": "12", "matcha|caramel": "8" });
    expect(plan.error).toBeUndefined();
    expect(plan.extra).toEqual([
      { item_id: "matcha", variant_id: "straw", qty: 7 },
      { item_id: "matcha", variant_id: "caramel", qty: 8 },
    ]);
    expect(plan.returns).toEqual([{ item_id: "matcha", return_qty: 10 }]);
  });

  it("uses what is already recorded for rows left empty", () => {
    const plan = planClose(groups, {});
    expect(plan.extra).toEqual([]);
    expect(plan.returns).toEqual([{ item_id: "matcha", return_qty: 25 }]);
  });

  it("rejects more than carried, and less than already recorded", () => {
    expect(planClose(groups, { "matcha|caramel": "26" }).error).toMatch(/melebihi/);
    expect(planClose(groups, { "matcha|straw": "4" }).error).toMatch(/kurang/);
  });
});

describe("extraAmount", () => {
  it("prices the sales not yet recorded", () => {
    const groups = closeGroups([carried({})], { matcha });
    const plan = planClose(groups, { "matcha|straw": "3", "matcha|caramel": "2" });
    expect(extraAmount(groups, plan.extra)).toBe(3 * 28000 + 2 * 25000);
  });
});

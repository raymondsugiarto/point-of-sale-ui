import { describe, expect, it } from "vitest";
import { cartKey, cartLines, cartRows, cartTotal, setQty } from "@/lib/cart";
import type { CatalogueItemOutput } from "@/lib/customer-api";

const items: CatalogueItemOutput[] = [
  {
    id: "matcha",
    name: "Matcha",
    category_name: "",
    price: 25000,
    points_earned: 0,
    variants: [
      { id: "straw", name: "Strawberry", extra_price: 3000 },
      { id: "caramel", name: "Caramel", extra_price: 0 },
    ],
  },
  { id: "latte", name: "Latte", category_name: "", price: 22000, points_earned: 0, variants: [] },
];

describe("cart", () => {
  it("keeps one line per item and variant and drops lines set to 0", () => {
    let cart = setQty({}, cartKey("matcha", "straw"), 2);
    cart = setQty(cart, cartKey("matcha", "caramel"), 1);
    cart = setQty(cart, cartKey("latte"), 3);
    cart = setQty(cart, cartKey("latte"), 0);
    expect(cartLines(cart)).toEqual([
      { item_id: "matcha", variant_id: "straw", qty: 2 },
      { item_id: "matcha", variant_id: "caramel", qty: 1 },
    ]);
  });

  it("sends no variant for an item without variants", () => {
    expect(cartLines(setQty({}, cartKey("latte"), 1))).toEqual([
      { item_id: "latte", variant_id: undefined, qty: 1 },
    ]);
  });

  it("caps a line at 99 and never goes negative", () => {
    expect(setQty({}, "a|", 500)["a|"]).toBe(99);
    expect(setQty({ "a|": 1 }, "a|", -3)).toEqual({});
  });

  it("totals units and rupiah, ignoring items that left the catalogue", () => {
    const cart = { "matcha|straw": 2, "latte|": 1, "gone|": 4 };
    expect(cartTotal(cart, items)).toEqual({ qty: 3, amount: 78000 });
  });
});

describe("cartRows", () => {
  it("adds names and the variant's extra price", () => {
    const cart = { [cartKey("matcha", "straw")]: 2, [cartKey("latte")]: 1, [cartKey("gone")]: 3 };
    expect(cartRows(cart, items)).toEqual([
      {
        key: "matcha|straw",
        itemName: "Matcha",
        variantName: "Strawberry",
        qty: 2,
        unitPrice: 28000,
      },
      { key: "latte|", itemName: "Latte", variantName: "", qty: 1, unitPrice: 22000 },
    ]);
  });
});

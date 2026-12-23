import { describe, expect, it } from "vitest";
import { sortItems } from "./item-sort";

const rows = [
  { name: "Kopi", price: 20000, qty: 3 },
  { name: "Americano", price: 25000, qty: 9 },
  { name: "Teh", price: 10000, qty: 5 },
];
const pick = (r: (typeof rows)[number]) => r;
const names = (k: Parameters<typeof sortItems>[1]) => sortItems(rows, k, pick).map((r) => r.name);

describe("sortItems", () => {
  it("keeps the server order by default", () => {
    expect(names("default")).toEqual(["Kopi", "Americano", "Teh"]);
  });
  it("sorts by manual order when provided, with missing order at the end", () => {
    const ordered = [
      { name: "Teh", price: 10000, qty: 5, order: 2 },
      { name: "Matcha", price: 25000, qty: 1 },
      { name: "Kopi", price: 20000, qty: 3, order: 1 },
      { name: "Americano", price: 25000, qty: 9 },
    ];
    expect(sortItems(ordered, "default", (r) => r).map((r) => r.name)).toEqual([
      "Kopi",
      "Teh",
      "Americano",
      "Matcha",
    ]);
  });
  it("sorts by name", () => {
    expect(names("name-asc")).toEqual(["Americano", "Kopi", "Teh"]);
    expect(names("name-desc")).toEqual(["Teh", "Kopi", "Americano"]);
  });
  it("sorts by price and quantity", () => {
    expect(names("price-asc")).toEqual(["Teh", "Kopi", "Americano"]);
    expect(names("price-desc")).toEqual(["Americano", "Kopi", "Teh"]);
    expect(names("qty-desc")).toEqual(["Americano", "Teh", "Kopi"]);
  });
});

export type ItemSortKey =
  "default" | "name-asc" | "name-desc" | "price-asc" | "price-desc" | "qty-desc";
export type ItemLayout = "list" | "grid";

export const ITEM_SORT_LABELS: Record<ItemSortKey, string> = {
  default: "Urutan manual",
  "name-asc": "Nama A–Z",
  "name-desc": "Nama Z–A",
  "price-asc": "Harga termurah",
  "price-desc": "Harga termahal",
  "qty-desc": "Jumlah dibawa terbanyak",
};

export interface Sortable {
  name: string;
  price: number;
  qty?: number;
}

/** Returns a sorted copy; "default" keeps the order the server sent (the manual sort_order). */
export function sortItems<T>(list: T[], key: ItemSortKey, pick: (row: T) => Sortable): T[] {
  if (key === "default") return list;
  const byName = (a: T, b: T) =>
    pick(a).name.localeCompare(pick(b).name, "id", { sensitivity: "base" });
  const sorted = [...list];
  switch (key) {
    case "name-asc":
      return sorted.sort(byName);
    case "name-desc":
      return sorted.sort((a, b) => byName(b, a));
    case "price-asc":
      return sorted.sort((a, b) => pick(a).price - pick(b).price || byName(a, b));
    case "price-desc":
      return sorted.sort((a, b) => pick(b).price - pick(a).price || byName(a, b));
    case "qty-desc":
      return sorted.sort((a, b) => (pick(b).qty ?? 0) - (pick(a).qty ?? 0) || byName(a, b));
  }
}

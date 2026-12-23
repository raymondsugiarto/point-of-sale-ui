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
  /** Manual catalogue position (1 = first); rows without one follow at the end. */
  order?: number;
}

/**
 * Returns a sorted copy. "default" orders by manual sort_order when any row provides it
 * (falling back to name for ties or missing order), otherwise keeps the order the server sent.
 */
export function sortItems<T>(list: T[], key: ItemSortKey, pick: (row: T) => Sortable): T[] {
  const byName = (a: T, b: T) =>
    pick(a).name.localeCompare(pick(b).name, "id", { sensitivity: "base" });
  if (key === "default") {
    if (!list.some((row) => pick(row).order !== undefined)) return list;
    return [...list].sort(
      (a, b) =>
        (pick(a).order ?? Number.MAX_SAFE_INTEGER) - (pick(b).order ?? Number.MAX_SAFE_INTEGER) ||
        byName(a, b),
    );
  }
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

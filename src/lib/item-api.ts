import { api, unwrap, type ListOutput, type PaginationInput } from "@/lib/api";

// Types mirror the backend DTOs exactly (names and snake_case fields).
// Money is whole rupiah per unit.

export interface ItemCategoryOutput {
  id: string;
  name: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface CreateItemCategoryInput {
  name: string;
}

export type UpdateItemCategoryInput = Partial<CreateItemCategoryInput>;

export interface ListItemCategoriesInput extends PaginationInput {
  search?: string;
}

/** A variant (flavour) an item is sold in; the master list is /variants. */
export interface ItemVariantOutput {
  id: string;
  name: string;
  is_active: boolean;
  /** Whole rupiah the item charges on top of its price per unit sold in this variant. */
  extra_price: number;
  /** Rupiah per cup for this variant; null = follows the item's commission. */
  commission: number | null;
}

/** Picks a variant for an item and the rupiah it adds to the item's price. */
export interface ItemVariantInput {
  variant_id: string;
  extra_price: number;
  /** null or omitted = follows the item's commission. PATCH replaces the list, so resend kept values. */
  commission?: number | null;
}

export interface ItemOutput {
  id: string;
  category_id: string;
  category_name: string;
  parent_id: string;
  code: string;
  name: string;
  price: number;
  cost_price: number;
  commission: number;
  /** Points one unit earns a registered customer when it is sold; 0 = none. */
  points_earned: number;
  is_active: boolean;
  /** Manual position in the organisation's item list; 1 = first. */
  sort_order: number;
  /** The flavours the item is sold in; empty when it has none. Stock is carried per item. */
  variants: ItemVariantOutput[];
  created_at: string | null;
  updated_at: string | null;
}

export interface CreateItemInput {
  category_id?: string;
  parent_id?: string;
  code?: string;
  name: string;
  price: number;
  cost_price: number;
  commission: number;
  points_earned?: number;
  is_active?: boolean;
  /** Replaces the item's variants when sent (an empty list removes them all). */
  variants?: ItemVariantInput[];
}

/** Fields that are left out are not changed; an empty category_id or parent_id clears it. */
export type UpdateItemInput = Partial<CreateItemInput>;

export interface ListItemsInput extends PaginationInput {
  search?: string;
  category_id?: string;
  is_active?: boolean;
}

const ITEMS = "/items";
const CATEGORIES = "/item-categories";
const itemById = (id: string) => `${ITEMS}/${encodeURIComponent(id)}`;
const categoryById = (id: string) => `${CATEGORIES}/${encodeURIComponent(id)}`;

export const itemApi = {
  async list(input: ListItemsInput = {}, signal?: AbortSignal): Promise<ListOutput<ItemOutput>> {
    return unwrap(await api.get<ListOutput<ItemOutput>>(ITEMS, { query: { ...input }, signal }));
  },

  async create(input: CreateItemInput): Promise<ItemOutput> {
    return unwrap(await api.post<ItemOutput>(ITEMS, input));
  },

  async update(id: string, input: UpdateItemInput): Promise<ItemOutput> {
    return unwrap(await api.patch<ItemOutput>(itemById(id), input));
  },

  /**
   * Saves the manual order. Items left out of the list follow after it; returns the final order
   * of all active items.
   */
  async reorder(itemIds: string[]): Promise<string[]> {
    return unwrap(await api.put<{ item_ids: string[] }>(`${ITEMS}/order`, { item_ids: itemIds }))
      .item_ids;
  },

  /** Returns the backend's confirmation message. */
  async remove(id: string): Promise<string> {
    return (await api.delete(itemById(id))).message;
  },

  async listCategories(
    input: ListItemCategoriesInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<ItemCategoryOutput>> {
    return unwrap(
      await api.get<ListOutput<ItemCategoryOutput>>(CATEGORIES, { query: { ...input }, signal }),
    );
  },

  async createCategory(input: CreateItemCategoryInput): Promise<ItemCategoryOutput> {
    return unwrap(await api.post<ItemCategoryOutput>(CATEGORIES, input));
  },

  async updateCategory(id: string, input: UpdateItemCategoryInput): Promise<ItemCategoryOutput> {
    return unwrap(await api.patch<ItemCategoryOutput>(categoryById(id), input));
  },

  /** Returns the backend's confirmation message. */
  async removeCategory(id: string): Promise<string> {
    return (await api.delete(categoryById(id))).message;
  },
};

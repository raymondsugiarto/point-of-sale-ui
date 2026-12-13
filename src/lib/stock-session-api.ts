import { api, unwrap, type ListOutput, type PaginationInput } from "@/lib/api";

// Types mirror the backend DTOs exactly (names and snake_case fields).

export type StockSessionStatus = "OPEN" | "CLOSED";

/** The part of an item's sold quantity that went out in one variant ("" = no variant). */
export interface SoldVariantOutput {
  variant_id: string;
  variant_name: string;
  qty: number;
}

export interface StockSessionItemOutput {
  item_id: string;
  item_name: string;
  out_qty: number;
  return_qty: number;
  /** Derived from the session's orders. */
  sold_qty: number;
  /** carried - sold - returned; meaningful once the session is closed. */
  variance_qty: number;
  /** sold_qty split by variant. */
  sold_variants: SoldVariantOutput[];
  /** Snapshots of the item when the session started (whole rupiah per unit). */
  price: number;
  cost_price: number;
  commission: number;
}

export interface StockSessionOutput {
  id: string;
  driver_id: string;
  driver_name: string;
  /** YYYY-MM-DD in the organization's time zone. */
  session_date: string;
  status: StockSessionStatus;
  opened_at: string | null;
  closed_at: string | null;
  notes: string;
  total_out_qty: number;
  total_return_qty: number;
  total_sold_qty: number;
  total_variance_qty: number;
  /** What the session's orders add up to (whole rupiah). */
  total_sales_amount: number;
  /** What the driver reported at closing; null until closed with an amount. */
  reported_amount: number | null;
  /** reported_amount - total_sales_amount (negative = short); null with reported_amount. */
  amount_variance: number | null;
  /** Only filled on the detail, create, update and close responses. */
  items: StockSessionItemOutput[];
}

export interface CarriedItemInput {
  item_id: string;
  out_qty: number;
}

export interface CreateStockSessionInput {
  /** Only with stock_session.manage_all; a driver always starts their own. */
  driver_id?: string;
  session_date?: string;
  notes?: string;
  items: CarriedItemInput[];
}

export interface UpdateStockSessionInput {
  notes?: string;
  items?: CarriedItemInput[];
}

export interface ReturnedItemInput {
  item_id: string;
  return_qty: number;
}

export interface CloseStockSessionInput {
  notes?: string;
  /** The sales money the driver holds, compared with the orders. */
  reported_amount?: number;
  items?: ReturnedItemInput[];
}

export interface ListStockSessionsInput extends PaginationInput {
  status?: StockSessionStatus;
  driver_id?: string;
  date_from?: string;
  date_to?: string;
}

const ROOT = "/stock-sessions";
const byId = (id: string) => `${ROOT}/${encodeURIComponent(id)}`;

export const stockSessionApi = {
  async list(
    input: ListStockSessionsInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<StockSessionOutput>> {
    return unwrap(
      await api.get<ListOutput<StockSessionOutput>>(ROOT, { query: { ...input }, signal }),
    );
  },

  async get(id: string, signal?: AbortSignal): Promise<StockSessionOutput> {
    return unwrap(await api.get<StockSessionOutput>(byId(id), { signal }));
  },

  /** Start Shift. 409 while the driver already has an open session. */
  async start(input: CreateStockSessionInput): Promise<StockSessionOutput> {
    return unwrap(await api.post<StockSessionOutput>(ROOT, input));
  },

  /** Change notes / carried quantities while the session is open. */
  async update(id: string, input: UpdateStockSessionInput): Promise<StockSessionOutput> {
    return unwrap(await api.patch<StockSessionOutput>(byId(id), input));
  },

  /** Close Shift. Items not listed come back as 0. */
  async close(id: string, input: CloseStockSessionInput): Promise<StockSessionOutput> {
    return unwrap(await api.post<StockSessionOutput>(`${byId(id)}/close`, input));
  },
};

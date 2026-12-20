import { api, unwrap, type ListOutput, type PaginationInput } from "@/lib/api";

// Types mirror the backend DTOs exactly (names and snake_case fields).
// Money is whole rupiah.

export type PaymentMethod = "CASH" | "QRIS";

export interface OrderItemOutput {
  item_id: string;
  item_name: string;
  variant_id: string;
  variant_name: string;
  /** Points the line earns the customer. */
  points: number;
  qty: number;
  price: number;
  subtotal: number;
}

export interface OrderOutput {
  id: string;
  code: string;
  source: string;
  status: string;
  driver_id: string;
  driver_name: string;
  stock_session_id: string;
  customer_id: string | null;
  /** Empty for a walk-in sale without a registered customer. */
  customer_name: string;
  customer_phone: string;
  payment_method: PaymentMethod | "";
  total_amount: number;
  /** What the order earns the customer, credited at pickup. */
  total_points: number;
  picked_up_at: string | null;
  total_qty: number;
  ordered_at: string | null;
  notes: string;
  /** Only filled on the detail and create responses. */
  items: OrderItemOutput[];
}

export interface OrderLineInput {
  item_id: string;
  /** Required when the item has active variants (and one of them); empty otherwise. */
  variant_id?: string;
  qty: number;
}

export interface CreateOrderInput {
  /** A driver's sale goes to their own open session; only order.manage_all needs to name one. */
  stock_session_id?: string;
  payment_method: PaymentMethod;
  notes?: string;
  items: OrderLineInput[];
}

export interface CashierOrderInput {
  payment_method: PaymentMethod;
  notes?: string;
  items: OrderLineInput[];
}

export interface PickupOrderInput {
  /** How the customer paid at pickup. */
  payment_method: PaymentMethod;
}

export interface ListOrdersInput extends PaginationInput {
  stock_session_id?: string;
  driver_id?: string;
  customer_id?: string;
}

const ROOT = "/orders";

export const orderApi = {
  async list(input: ListOrdersInput = {}, signal?: AbortSignal): Promise<ListOutput<OrderOutput>> {
    return unwrap(await api.get<ListOutput<OrderOutput>>(ROOT, { query: { ...input }, signal }));
  },

  async get(id: string, signal?: AbortSignal): Promise<OrderOutput> {
    return unwrap(await api.get<OrderOutput>(`${ROOT}/${encodeURIComponent(id)}`, { signal }));
  },

  /**
   * Hands a customer order over: it becomes completed, counted as sold, paid, and its points are
   * credited to the customer. 409 when it is not waiting or the driver has no open session.
   */
  async pickup(id: string, input: PickupOrderInput): Promise<OrderOutput> {
    return unwrap(await api.post<OrderOutput>(`${ROOT}/${encodeURIComponent(id)}/pickup`, input));
  },

  /** Record a walk-in sale. 409 when the stock session is closed or the driver has no open one. */
  async create(input: CreateOrderInput): Promise<OrderOutput> {
    return unwrap(await api.post<OrderOutput>(ROOT, input));
  },

  /** Cashier sale: no stock session; completed and paid at once (order.create). */
  async createCashier(input: CashierOrderInput): Promise<OrderOutput> {
    return unwrap(await api.post<OrderOutput>(`${ROOT}/cashier`, input));
  },
};

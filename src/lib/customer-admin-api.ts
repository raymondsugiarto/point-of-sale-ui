import { api, unwrap, type ListOutput, type PaginationInput } from "@/lib/api";

// Admin Console view of the organization's customers (GET /customers). Types mirror the backend
// DTOs exactly; money is whole rupiah. Their transactions are orderApi.list({ customer_id }).

export interface CustomerDetailOutput {
  id: string;
  full_name: string;
  /** E.164, e.g. +6281234567890 */
  phone_number: string;
  points_balance: number;
  orders_count: number;
  /** Sum of the customer's COMPLETED orders. */
  total_spent: number;
  last_order_at: string | null;
  created_at: string | null;
}

export interface ListCustomersInput extends PaginationInput {
  search?: string;
}

export const customerAdminApi = {
  async list(
    input: ListCustomersInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<CustomerDetailOutput>> {
    return unwrap(
      await api.get<ListOutput<CustomerDetailOutput>>("/customers", {
        query: { ...input },
        signal,
      }),
    );
  },

  async get(id: string, signal?: AbortSignal): Promise<CustomerDetailOutput> {
    return unwrap(
      await api.get<CustomerDetailOutput>(`/customers/${encodeURIComponent(id)}`, { signal }),
    );
  },
};

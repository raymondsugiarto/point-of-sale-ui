import { api, unwrap, type ListOutput, type PaginationInput } from "@/lib/api";

// Admin Console rewards (GET /rewards). Types mirror the backend DTOs exactly (names and
// snake_case fields). Customers use customerApi.rewards / redeem instead.

export interface RewardOutput {
  id: string;
  name: string;
  description: string;
  /** The free item handed over; empty when the reward is not an item. */
  item_id: string;
  item_name: string;
  item_qty: number;
  points_cost: number;
  /** Units left; null = unlimited. */
  stock: number | null;
  is_active: boolean;
  created_at: string | null;
  updated_at: string | null;
}

export interface CreateRewardInput {
  name: string;
  description?: string;
  item_id?: string;
  item_qty: number;
  points_cost: number;
  /** Omitted = unlimited. */
  stock?: number;
  is_active?: boolean;
}

/** Fields left out are not changed; an empty item_id removes the item; stock -1 = unlimited. */
export type UpdateRewardInput = Partial<CreateRewardInput>;

export interface ListRewardsInput extends PaginationInput {
  search?: string;
  is_active?: boolean;
}

/** Stock value of an update that makes a reward unlimited again. */
export const NO_STOCK_LIMIT = -1;

export interface RedemptionOutput {
  id: string;
  /** RDM-YYYYMMDD-NNNN: what the customer shows the driver. */
  code: string;
  reward_id: string;
  reward_name: string;
  item_name: string;
  item_qty: number;
  points_spent: number;
  status: string;
  redeemed_at: string | null;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  /** Only in the response of a redeem call: the points left. */
  balance_after: number | null;
}

const ROOT = "/rewards";
const byId = (id: string) => `${ROOT}/${encodeURIComponent(id)}`;

export const rewardApi = {
  async list(
    input: ListRewardsInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<RewardOutput>> {
    return unwrap(await api.get<ListOutput<RewardOutput>>(ROOT, { query: { ...input }, signal }));
  },

  async create(input: CreateRewardInput): Promise<RewardOutput> {
    return unwrap(await api.post<RewardOutput>(ROOT, input));
  },

  async update(id: string, input: UpdateRewardInput): Promise<RewardOutput> {
    return unwrap(await api.patch<RewardOutput>(byId(id), input));
  },

  async remove(id: string): Promise<string> {
    return (await api.delete(byId(id))).message;
  },

  /** Redemptions of every customer, newest first. */
  async redemptions(
    input: PaginationInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<RedemptionOutput>> {
    return unwrap(
      await api.get<ListOutput<RedemptionOutput>>("/redemptions", { query: { ...input }, signal }),
    );
  },
};

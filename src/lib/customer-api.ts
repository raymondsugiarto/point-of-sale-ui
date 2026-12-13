import {
  api,
  readToken,
  unwrap,
  writeToken,
  type ListOutput,
  type PaginationInput,
} from "@/lib/api";
import type { OrderLineInput, OrderOutput } from "@/lib/order-api";
import type { RedemptionOutput } from "@/lib/reward-api";

// Types mirror the backend DTOs exactly (names and snake_case fields).
// The customer area has its own session, kept apart from the consoles.

export interface CustomerOutput {
  id: string;
  full_name: string;
  /** E.164, e.g. +6281234567890 */
  phone_number: string;
  points_balance: number;
}

export interface SignUpCustomerInput {
  full_name: string;
  phone_number: string;
}

export interface SignInCustomerInput {
  phone_number: string;
}

export interface SignUpCustomerOutput {
  token: string;
  expires_at: string;
  customer: CustomerOutput;
}

/** Whose QR a token is. */
export interface DriverInfoOutput {
  driver_name: string;
  organization_name: string;
}

export interface CatalogueVariantOutput {
  id: string;
  name: string;
  /** Whole rupiah added to the item's price for this flavour. */
  extra_price: number;
}

/** An item a customer can order (cost and commission are never exposed). */
export interface CatalogueItemOutput {
  id: string;
  name: string;
  category_name: string;
  price: number;
  /** What one unit earns the customer once the order is picked up. */
  points_earned: number;
  variants: CatalogueVariantOutput[];
}

/** A reward a customer can still redeem; the stock count is not shown. */
export interface CustomerRewardOutput {
  id: string;
  name: string;
  description: string;
  item_name: string;
  item_qty: number;
  points_cost: number;
}

export interface PlaceOrderInput {
  /** The scanned QR; says which driver serves the order. Paid at pickup. */
  qr_token: string;
  notes?: string;
  items: OrderLineInput[];
}

/** The customer session (kept apart from the consoles'). */
export const readCustomerToken = (): string | null => readToken("customer");
export const writeCustomerToken = (token: string | null): void => writeToken("customer", token);

// Signed-in calls send the customer session; the public ones (sign-up, sign-in, QR info) send none.
const opts = { console: "customer" } as const;
const publicOpts = { token: null } as const;

export const customerApi = {
  async signUp(input: SignUpCustomerInput): Promise<SignUpCustomerOutput> {
    return unwrap(await api.post<SignUpCustomerOutput>("/customer/sign-up", input, publicOpts));
  },

  /** The phone number is the only credential for now. 404 when it is not registered. */
  async signIn(input: SignInCustomerInput): Promise<SignUpCustomerOutput> {
    return unwrap(await api.post<SignUpCustomerOutput>("/customer/sign-in", input, publicOpts));
  },

  async driverInfo(qrToken: string, signal?: AbortSignal): Promise<DriverInfoOutput> {
    return unwrap(
      await api.get<DriverInfoOutput>(`/customer/drivers/${encodeURIComponent(qrToken)}`, {
        ...publicOpts,
        signal,
      }),
    );
  },

  async me(signal?: AbortSignal): Promise<CustomerOutput> {
    return unwrap(await api.get<CustomerOutput>("/customer/me", { ...opts, signal }));
  },

  async items(signal?: AbortSignal): Promise<CatalogueItemOutput[]> {
    return unwrap(await api.get<CatalogueItemOutput[]>("/customer/items", { ...opts, signal }));
  },

  async placeOrder(input: PlaceOrderInput): Promise<OrderOutput> {
    return unwrap(await api.post<OrderOutput>("/customer/orders", input, opts));
  },

  /** Rewards still redeemable, cheapest first. */
  async rewards(signal?: AbortSignal): Promise<CustomerRewardOutput[]> {
    return unwrap(await api.get<CustomerRewardOutput[]>("/customer/rewards", { ...opts, signal }));
  },

  /** Spends points on a reward. 409 when the points are not enough. */
  async redeem(rewardId: string): Promise<RedemptionOutput> {
    return unwrap(
      await api.post<RedemptionOutput>(
        `/customer/rewards/${encodeURIComponent(rewardId)}/redeem`,
        {},
        opts,
      ),
    );
  },

  async redemptions(
    input: PaginationInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<RedemptionOutput>> {
    return unwrap(
      await api.get<ListOutput<RedemptionOutput>>("/customer/redemptions", {
        ...opts,
        query: { ...input },
        signal,
      }),
    );
  },

  async orders(
    input: PaginationInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<OrderOutput>> {
    return unwrap(
      await api.get<ListOutput<OrderOutput>>("/customer/orders", {
        ...opts,
        query: { ...input },
        signal,
      }),
    );
  },
};

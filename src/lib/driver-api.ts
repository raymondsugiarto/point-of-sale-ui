import { api, unwrap, type ListOutput, type PaginationInput } from "@/lib/api";

// Types mirror the backend DTOs exactly (names and snake_case fields).

export interface DriverOutput {
  /** The user id: the key stock sessions, orders and payroll use for a driver. */
  id: string;
  full_name: string;
  /** Name shown to customers; empty = use full_name. */
  display_name: string;
  email: string;
  phone_number: string;
  status: string;
  is_active: boolean;
  /** The driver's QR link is /d/<qr_token> on the organization's domain. */
  qr_token: string;
  qr_rotated_at: string | null;
  created_at: string | null;
}

export interface ListDriversInput extends PaginationInput {
  search?: string;
  is_active?: boolean;
}

export interface CreateDriverInput {
  full_name: string;
  phone_number: string;
  email?: string;
  password: string;
  display_name?: string;
}

export interface UpdateDriverInput {
  full_name?: string;
  display_name?: string;
  is_active?: boolean;
}

export interface SetDriverPasswordInput {
  password: string;
}

const ROOT = "/drivers";
const byId = (id: string) => `${ROOT}/${encodeURIComponent(id)}`;

export const driverApi = {
  async list(
    input: ListDriversInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<DriverOutput>> {
    return unwrap(await api.get<ListOutput<DriverOutput>>(ROOT, { query: { ...input }, signal }));
  },

  async create(input: CreateDriverInput): Promise<DriverOutput> {
    return unwrap(await api.post<DriverOutput>(ROOT, input));
  },

  async update(id: string, input: UpdateDriverInput): Promise<DriverOutput> {
    return unwrap(await api.patch<DriverOutput>(byId(id), input));
  },

  async setPassword(id: string, input: SetDriverPasswordInput): Promise<string> {
    return (await api.put(`${byId(id)}/password`, input)).message;
  },

  /** Gives the driver a new QR token; the old one stops working at once. */
  async rotateQr(id: string): Promise<DriverOutput> {
    return unwrap(await api.post<DriverOutput>(`${byId(id)}/qr`, {}));
  },

  /** 409 while the driver has an open stock session. */
  async remove(id: string): Promise<string> {
    return (await api.delete(byId(id))).message;
  },
};

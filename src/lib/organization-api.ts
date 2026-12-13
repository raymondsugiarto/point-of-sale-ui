import { api, unwrap, type ListOutput, type PaginationInput } from "@/lib/api";

// Types mirror the backend DTOs exactly (names and snake_case fields).

export type OrganizationStatus = "active" | "inactive";

export interface OrganizationOutput {
  id: string;
  code: string;
  name: string;
  /** Own domain: staff sign in there and driver QR codes point there. */
  origin: string;
  /** IANA name, e.g. Asia/Jakarta. */
  timezone: string;
  status: OrganizationStatus;
  /** Staff users (Admin Organisasi and drivers). */
  user_count: number;
  created_at: string | null;
}

export interface CreateOrganizationInput {
  name: string;
  domain: string;
  timezone?: string;
}

/** Fields that are left out are not changed; an empty `origin` clears the domain. */
export interface UpdateOrganizationInput {
  name?: string;
  timezone?: string;
  status?: OrganizationStatus;
  origin?: string;
}

export interface ListOrganizationsInput extends PaginationInput {
  search?: string;
  status?: OrganizationStatus;
}

/** `GET /organizations?view=summary`. */
export interface SummaryOutput {
  organizations: number;
  active_organizations: number;
  inactive_organizations: number;
  staff_users: number;
}

export interface StaffOutput {
  id: string;
  full_name: string;
  email: string;
  /** Local form, e.g. 081234567890. */
  phone_number: string;
  status: string;
  /** Names of the roles the user holds, e.g. ["ADMIN"]. */
  roles: string[];
  last_login_at: string | null;
  created_at: string | null;
}

export interface CreateStaffInput {
  full_name: string;
  email: string;
  phone_number: string;
  password: string;
  /** Omitted = the organization's ADMIN role. */
  role_ids?: string[];
}

export interface UpdateStaffInput {
  password: string;
}

const ROOT = "/organizations";
const byId = (id: string) => `${ROOT}/${encodeURIComponent(id)}`;
const staffRoot = (orgId: string) => `${byId(orgId)}/users`;
const platform = { console: "platform" } as const;

export const organizationApi = {
  async list(
    input: ListOrganizationsInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<OrganizationOutput>> {
    return unwrap(
      await api.get<ListOutput<OrganizationOutput>>(ROOT, {
        ...platform,
        query: { ...input },
        signal,
      }),
    );
  },

  async summary(signal?: AbortSignal): Promise<SummaryOutput> {
    return unwrap(
      await api.get<SummaryOutput>(ROOT, { ...platform, query: { view: "summary" }, signal }),
    );
  },

  async create(input: CreateOrganizationInput): Promise<OrganizationOutput> {
    return unwrap(await api.post<OrganizationOutput>(ROOT, input, platform));
  },

  async update(id: string, input: UpdateOrganizationInput): Promise<OrganizationOutput> {
    return unwrap(await api.patch<OrganizationOutput>(byId(id), input, platform));
  },

  async listStaff(orgId: string, signal?: AbortSignal): Promise<ListOutput<StaffOutput>> {
    return unwrap(
      await api.get<ListOutput<StaffOutput>>(staffRoot(orgId), { ...platform, signal }),
    );
  },

  async createStaff(orgId: string, input: CreateStaffInput): Promise<StaffOutput> {
    return unwrap(await api.post<StaffOutput>(staffRoot(orgId), input, platform));
  },

  /** Sets a new password for both logins. Returns the backend's confirmation message. */
  async updateStaff(orgId: string, id: string, input: UpdateStaffInput): Promise<string> {
    return (await api.patch(`${staffRoot(orgId)}/${encodeURIComponent(id)}`, input, platform))
      .message;
  },

  /** Returns the backend's confirmation message. */
  async removeStaff(orgId: string, id: string): Promise<string> {
    return (await api.delete(`${staffRoot(orgId)}/${encodeURIComponent(id)}`, platform)).message;
  },
};

import { api, unwrap, type ListOutput, type PaginationInput } from "@/lib/api";

// Types mirror the backend DTOs exactly (names and snake_case fields).

export type PermissionScope = "platform" | "organization";

export interface PermissionOutput {
  id: string;
  /** module.action, e.g. item.manage — unique within its scope. */
  code: string;
  module: string;
  action: string;
  status: "active" | "inactive";
  scope: PermissionScope;
  role_count: number;
  created_at: string | null;
}

export interface RoleOutput {
  id: string;
  name: string;
  organization_id: string;
  organization_name: string;
  parent_id: string;
  parent_name: string;
  status: "active" | "inactive";
  scope: PermissionScope;
  /** Built-in roles (ROOT, ADMIN, DRIVER) cannot be changed. */
  system: boolean;
  permission_count: number;
  user_count: number;
  /** Only on the detail response. */
  permission_ids?: string[];
}

export interface ListRolesInput {
  scope?: PermissionScope;
  organization_id?: string;
  search?: string;
}

export interface ListPermissionsInput {
  scope?: PermissionScope;
  search?: string;
}

export interface AccessUserOutput {
  id: string;
  full_name: string;
  email: string;
  user_type: string;
  organization_id: string;
  organization_name: string;
  roles: { id: string; name: string }[];
}

export interface ListAccessUsersInput extends PaginationInput {
  search?: string;
  user_type?: "ADMIN" | "COMPANY";
}

const platform = { console: "platform" } as const;
const roleById = (id: string) => `/roles/${encodeURIComponent(id)}`;

export const accessApi = {
  async listPermissions(
    input: ListPermissionsInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<PermissionOutput>> {
    return unwrap(
      await api.get<ListOutput<PermissionOutput>>("/permissions", {
        ...platform,
        query: { ...input },
        signal,
      }),
    );
  },

  async listRoles(
    input: ListRolesInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<RoleOutput>> {
    return unwrap(
      await api.get<ListOutput<RoleOutput>>("/roles", { ...platform, query: { ...input }, signal }),
    );
  },

  async getRole(id: string, signal?: AbortSignal): Promise<RoleOutput> {
    return unwrap(await api.get<RoleOutput>(roleById(id), { ...platform, signal }));
  },

  async setRolePermissions(id: string, permissionIds: string[]): Promise<RoleOutput> {
    return unwrap(
      await api.put<RoleOutput>(
        `${roleById(id)}/permissions`,
        { permission_ids: permissionIds },
        platform,
      ),
    );
  },

  async listUsers(
    input: ListAccessUsersInput = {},
    signal?: AbortSignal,
  ): Promise<ListOutput<AccessUserOutput>> {
    return unwrap(
      await api.get<ListOutput<AccessUserOutput>>("/users", {
        ...platform,
        query: { ...input },
        signal,
      }),
    );
  },

  async setUserRoles(id: string, roleIds: string[]): Promise<AccessUserOutput> {
    return unwrap(
      await api.put<AccessUserOutput>(
        `/users/${encodeURIComponent(id)}/roles`,
        { role_ids: roleIds },
        platform,
      ),
    );
  },
};

/** Human label for a permission module (falls back to the raw module). */
export function moduleLabel(module: string): string {
  const labels: Record<string, string> = {
    dashboard: "Dashboard",
    organization: "Organisasi",
    organization_user: "Pengguna organisasi",
    role: "Peran",
    permission: "Izin",
    user_role: "Peran pengguna",
    item: "Item",
    user: "Pengguna",
    driver_qr: "QR driver",
    stock_session: "Sesi stok",
    order: "Order",
    driver_location: "Lokasi driver",
    customer: "Customer",
    customer_otp: "Kode transaksi customer",
    point_config: "Konversi poin",
    point_mutation: "Mutasi poin",
    reward: "Reward",
    redemption: "Penukaran reward",
    payroll: "Gaji & komisi",
    cash: "Kas",
    accounting: "Akuntansi",
    report: "Laporan",
    activity_log: "Log aktivitas",
  };
  return labels[module] ?? module;
}

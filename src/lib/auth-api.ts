import { api, unwrap, type Console } from "@/lib/api";

// Types mirror the backend DTOs exactly (names and snake_case fields).

export interface LoginInput {
  username: string;
  password: string;
}

export interface SessionUserOutput {
  id: string;
  full_name: string;
  email: string;
  user_type: string;
  organization_id: string;
}

export interface LoginOutput {
  token: string;
  expires_at: string;
  user: SessionUserOutput;
}

export interface ChangePasswordInput {
  current_password: string;
  new_password: string;
}

/** The signed-in user with roles and permissions (the API enforces the permissions). */
export interface MeOutput {
  user_id: string;
  organization_id: string;
  user_type: string;
  full_name: string;
  email: string;
  phone_number: string;
  organization_name: string;
  organization_timezone: string;
  roles: string[];
  permissions: string[];
}

export interface BrandingOrganization {
  id: string;
  code: string;
  name: string;
  origin: string;
  timezone: string;
}

export interface BrandingOutput {
  organization: BrandingOrganization | null;
}

const ROOT = "/auth";

export const authApi = {
  /** Admin Console sign-in (organization users, bound to the request's domain). */
  async login(input: LoginInput): Promise<LoginOutput> {
    return unwrap(await api.post<LoginOutput>(`${ROOT}/login`, input, { token: null }));
  },

  /** Platform Console sign-in (platform users). */
  async platformLogin(input: LoginInput): Promise<LoginOutput> {
    return unwrap(await api.post<LoginOutput>(`${ROOT}/platform/login`, input, { token: null }));
  },

  async me(console: Console, signal?: AbortSignal): Promise<MeOutput> {
    return unwrap(await api.get<MeOutput>(`${ROOT}/me`, { console, signal }));
  },

  /** Returns the backend's confirmation message. */
  async changePassword(console: Console, input: ChangePasswordInput): Promise<string> {
    return (await api.post(`${ROOT}/password`, input, { console })).message;
  },

  /** The organization of the domain the browser is on (public). */
  async branding(): Promise<BrandingOutput> {
    return unwrap(await api.get<BrandingOutput>("/branding", { token: null }));
  },
};

/** Up to two initials from a full name ("Budi Santoso" → "BS"). */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0];
  if (!first) return "?";
  const last = words.length > 1 ? words[words.length - 1]?.[0] : "";
  return (first + (last ?? "")).toUpperCase();
}

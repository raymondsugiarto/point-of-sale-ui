/**
 * Which permission codes open which page. `/auth/me` returns only the codes of the caller's own
 * console (organization codes for /admin, platform codes for /platform), so the same code can
 * appear in both rule sets. The UI only hides what the caller cannot use; the API stays the source
 * of truth and answers 403.
 */

/** Holder of effective permission codes, from GET /auth/me. */
export interface WithPermissions {
  permissions?: string[] | null;
}

/** True when the user holds at least one of codes. */
export function hasPermission(
  user: WithPermissions | null | undefined,
  ...codes: string[]
): boolean {
  const held = user?.permissions ?? [];
  return codes.some((c) => held.includes(c));
}

/** Path prefix → codes (any of). Longest prefix wins; "exact" matches only itself. */
interface RouteRule {
  path: string;
  codes: string[];
  exact?: boolean;
}

const ROUTE_RULES: RouteRule[] = [
  { path: "/admin", codes: ["dashboard.read"], exact: true },
  { path: "/admin/items", codes: ["item.read", "item.manage"] },
  { path: "/admin/stock-sessions", codes: ["stock_session.read", "stock_session.manage"] },
  { path: "/admin/points", codes: ["point_config.read", "point_config.manage"] },
  { path: "/admin/rewards", codes: ["reward.read", "reward.manage"] },
  { path: "/admin/cashier", codes: ["order.create"] },
  { path: "/admin/orders", codes: ["order.read"] },
  { path: "/admin/customers", codes: ["customer.read"] },
  { path: "/admin/drivers", codes: ["user.read", "user.manage"] },
  { path: "/admin/payroll", codes: ["payroll.read", "payroll.manage"] },
  { path: "/admin/activity-logs", codes: ["activity_log.read"] },
  { path: "/platform", codes: ["organization.read"], exact: true },
  { path: "/platform/organizations", codes: ["organization.read"] },
  { path: "/platform/roles", codes: ["role.manage"] },
  { path: "/platform/users", codes: ["user_role.manage"] },
];

function routeRule(pathname: string): RouteRule | undefined {
  let best: RouteRule | undefined;
  for (const r of ROUTE_RULES) {
    const match = r.exact
      ? pathname === r.path
      : pathname === r.path || pathname.startsWith(`${r.path}/`);
    if (match && (!best || r.path.length > best.path.length)) best = r;
  }
  return best;
}

/** Whether the user may open pathname (pages without a rule are open to every signed-in user). */
export function canOpen(user: WithPermissions | null | undefined, pathname: string): boolean {
  const codes = routeRule(pathname)?.codes ?? [];
  return codes.length === 0 || hasPermission(user, ...codes);
}

import { describe, expect, it } from "vitest";
import { canOpen, hasPermission } from "@/lib/permissions";

describe("permissions", () => {
  const driver = { permissions: ["dashboard.read", "order.create"] };
  const admin = { permissions: ["dashboard.read", "activity_log.read"] };

  it("hasPermission is true when any code is held", () => {
    expect(hasPermission(driver, "order.create", "x.y")).toBe(true);
    expect(hasPermission(driver, "activity_log.read")).toBe(false);
    expect(hasPermission(null, "dashboard.read")).toBe(false);
  });

  it("canOpen follows the longest matching route rule", () => {
    expect(canOpen(admin, "/admin")).toBe(true);
    expect(canOpen(admin, "/admin/activity-logs")).toBe(true);
    expect(canOpen(driver, "/admin/activity-logs")).toBe(false);
    expect(canOpen(driver, "/admin/unknown-page")).toBe(true);
  });

  it("stock sessions open for drivers and admins, items only with item permissions", () => {
    const driverWithSessions = { permissions: ["stock_session.read", "stock_session.manage"] };
    expect(canOpen(driverWithSessions, "/admin/stock-sessions")).toBe(true);
    expect(canOpen(driverWithSessions, "/admin/items")).toBe(false);
    expect(canOpen({ permissions: ["item.read"] }, "/admin/items")).toBe(true);
  });

  it("canOpen is false for a rule while the profile is still loading", () => {
    expect(canOpen(null, "/admin/activity-logs")).toBe(false);
  });
});

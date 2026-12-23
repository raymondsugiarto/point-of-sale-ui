import { describe, expect, it } from "vitest";
import { monthRange } from "./month-range";

describe("monthRange", () => {
  it("returns empty bounds for blank or invalid input", () => {
    expect(monthRange("")).toEqual({});
    expect(monthRange("2026-13")).toEqual({});
    expect(monthRange("invalid")).toEqual({});
  });

  it("returns first and last day of normal and leap-year months", () => {
    expect(monthRange("2026-12")).toEqual({ date_from: "2026-12-01", date_to: "2026-12-31" });
    expect(monthRange("2026-04")).toEqual({ date_from: "2026-04-01", date_to: "2026-04-30" });
    expect(monthRange("2026-02")).toEqual({ date_from: "2026-02-01", date_to: "2026-02-28" });
    expect(monthRange("2024-02")).toEqual({ date_from: "2024-02-01", date_to: "2024-02-29" });
  });
});

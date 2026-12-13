import { describe, expect, it } from "vitest";
import { normalizeIndonesianPhone } from "@/lib/phone";

describe("normalizeIndonesianPhone", () => {
  it("normalizes 08…, 62… and +62… to E.164", () => {
    expect(normalizeIndonesianPhone("0812-3456-7890")).toBe("+6281234567890");
    expect(normalizeIndonesianPhone("+62 812 3456 7890")).toBe("+6281234567890");
    expect(normalizeIndonesianPhone("6281234567890")).toBe("+6281234567890");
  });

  it("rejects numbers that are not Indonesian or too short", () => {
    for (const bad of ["", "abc", "12", "+1 555 0100", "0012345678"]) {
      expect(normalizeIndonesianPhone(bad)).toBeNull();
    }
  });
});

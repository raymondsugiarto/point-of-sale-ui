import { describe, expect, it } from "vitest";
import { formatRupiah } from "@/lib/format";

describe("formatRupiah", () => {
  it("formats whole rupiah with Indonesian separators and no decimals", () => {
    expect(formatRupiah(22000)).toBe("Rp 22.000");
    expect(formatRupiah(0)).toBe("Rp 0");
    expect(formatRupiah(1250000)).toBe("Rp 1.250.000");
  });
});

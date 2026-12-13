"use client";

import { formatRupiah } from "@/lib/format";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface CloseAmountProps {
  /** What the system expects: the orders so far plus the sales typed in this closing. */
  expected: number;
  /** The typed amount (digits only). */
  value: string;
  onChange: (value: string) => void;
}

/** The sales money the driver holds at closing, next to what the orders add up to. */
export function CloseAmount({ expected, value, onChange }: CloseAmountProps) {
  const reported = value === "" ? null : Number.parseInt(value, 10);
  const diff = reported === null ? null : reported - expected;
  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-muted-foreground">Penjualan menurut sistem</span>
        <span className="font-semibold tabular-nums">{formatRupiah(expected)}</span>
      </div>
      <Label htmlFor="close-reported">Nominal penjualan yang Anda pegang (Rp)</Label>
      <Input
        id="close-reported"
        inputMode="numeric"
        className="text-base"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
      />
      {diff !== null && diff !== 0 ? (
        <FieldError>
          {diff < 0 ? "Kurang" : "Lebih"} {formatRupiah(Math.abs(diff))} dari sistem
        </FieldError>
      ) : diff === 0 ? (
        <p className="text-sm text-primary">Sesuai dengan sistem.</p>
      ) : null}
    </div>
  );
}

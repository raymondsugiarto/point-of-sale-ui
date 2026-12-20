"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { payrollSettingsApi, type PayrollSettingsInput } from "@/lib/payroll-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

type Key = keyof PayrollSettingsInput;

const FIELDS: { key: Key; label: string; hint: string; max: number; min: number }[] = [
  {
    key: "daily_target",
    label: "Target harian (cup)",
    hint: "Dipakai bonus target dan syarat lembur.",
    min: 1,
    max: 100000,
  },
  {
    key: "commission_start_cup",
    label: "Komisi mulai cup ke-",
    hint: "Tarif komisi diambil dari item atau varian.",
    min: 1,
    max: 100000,
  },
  {
    key: "overtime_after_hours",
    label: "Lembur setelah (jam)",
    hint: "Dihitung sejak sesi dibuka.",
    min: 1,
    max: 24,
  },
  {
    key: "overtime_block_hours",
    label: "Satu blok lembur (jam)",
    hint: "Hanya blok penuh yang dibayar.",
    min: 1,
    max: 24,
  },
];

type Form = Record<Key, string>;

interface SettingsCardProps {
  canManage: boolean;
}

/** Values the pay rules share: daily target, first paid cup and when overtime starts. */
export function SettingsCard({ canManage }: SettingsCardProps) {
  const [form, setForm] = React.useState<Form | null>(null);
  const [isDefault, setIsDefault] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  const apply = React.useCallback((out: PayrollSettingsInput & { is_default: boolean }) => {
    setForm({
      daily_target: String(out.daily_target),
      commission_start_cup: String(out.commission_start_cup),
      overtime_after_hours: String(out.overtime_after_hours),
      overtime_block_hours: String(out.overtime_block_hours),
    });
    setIsDefault(out.is_default);
  }, []);

  React.useEffect(() => {
    const ctrl = new AbortController();
    payrollSettingsApi
      .get(ctrl.signal)
      .then(apply)
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted)
          setError(errorMessage(err, "Tidak dapat memuat pengaturan gaji."));
      });
    return () => ctrl.abort();
  }, [apply]);

  async function save() {
    if (!form) return;
    const input = {} as PayrollSettingsInput;
    for (const f of FIELDS) {
      const n = Number.parseInt(form[f.key] || "0", 10);
      if (!(n >= f.min && n <= f.max)) {
        setError(`${f.label} harus antara ${f.min} dan ${f.max}.`);
        return;
      }
      input[f.key] = n;
    }
    setSaving(true);
    setError(null);
    try {
      apply(await payrollSettingsApi.save(input));
      toast.success("Pengaturan gaji disimpan");
    } catch (err) {
      setError(errorMessage(err, "Tidak dapat menyimpan pengaturan gaji."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pengaturan gaji</CardTitle>
        <CardDescription>
          {isDefault
            ? "Masih memakai nilai bawaan. Simpan untuk menetapkannya."
            : "Nilai yang dipakai bersama oleh aturan gaji."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {form === null ? (
          error ? (
            <div
              role="alert"
              className="rounded-md bg-destructive/10 px-4 py-6 text-center text-sm text-destructive"
            >
              {error}
            </div>
          ) : (
            <Skeleton className="h-16 w-full" />
          )
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-4">
              {FIELDS.map((f) => (
                <div key={f.key} className="space-y-2">
                  <Label htmlFor={`setting-${f.key}`}>{f.label}</Label>
                  <Input
                    id={`setting-${f.key}`}
                    inputMode="numeric"
                    disabled={!canManage}
                    value={form[f.key]}
                    onChange={(e) =>
                      setForm({ ...form, [f.key]: e.target.value.replace(/\D/g, "") })
                    }
                  />
                  <p className="text-xs text-muted-foreground">{f.hint}</p>
                </div>
              ))}
            </div>
            {canManage ? (
              <Button onClick={() => void save()} disabled={saving}>
                {saving ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                Simpan pengaturan
              </Button>
            ) : null}
            {error ? <FieldError role="alert">{error}</FieldError> : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}

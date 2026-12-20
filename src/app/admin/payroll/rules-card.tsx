"use client";

import * as React from "react";
import { Loader2Icon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import {
  salaryComponentApi,
  type ComponentType,
  type SalaryComponentOutput,
} from "@/lib/payroll-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDeleteDialog } from "../items/confirm-delete-dialog";

const TYPES: { value: ComponentType; label: string }[] = [
  { value: "MEAL_ALLOWANCE", label: "Uang makan (per sesi)" },
  { value: "ATTENDANCE_BONUS", label: "Bonus kehadiran (per sesi)" },
  { value: "BONUS_TARGET", label: "Bonus target (per sesi)" },
  { value: "OVERTIME_BONUS", label: "Bonus lembur (per blok)" },
];

function describe(c: SalaryComponentOutput): string {
  const need = [
    c.min_cups > 0 ? `min ${c.min_cups} cup` : "",
    c.min_hours > 0 ? `kerja ${c.min_hours} jam` : "",
  ]
    .filter(Boolean)
    .join(" + ");
  switch (c.component_type) {
    case "MEAL_ALLOWANCE":
      return need ? `Uang makan per sesi (${need})` : "Uang makan per sesi";
    case "ATTENDANCE_BONUS":
      return need ? `Bonus kehadiran per sesi (${need})` : "Bonus kehadiran per sesi";
    case "BONUS_TARGET":
      return c.minimum_target === 0
        ? "Bonus jika mencapai target harian"
        : `Bonus jika terjual ≥ ${c.minimum_target} pcs dalam satu sesi`;
    case "OVERTIME_BONUS":
      return `Bonus lembur per blok jam (target harian tercapai, min ${c.min_cups} cup di jam lembur)`;
  }
}

interface RulesCardProps {
  canManage: boolean;
}

/** The pay rules: one meal allowance per session and bonus tiers by units sold in a session. */
export function RulesCard({ canManage }: RulesCardProps) {
  const [rules, setRules] = React.useState<SalaryComponentOutput[] | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [type, setType] = React.useState<ComponentType>("MEAL_ALLOWANCE");
  const [target, setTarget] = React.useState("");
  const [minCups, setMinCups] = React.useState("");
  const [minHours, setMinHours] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [toDelete, setToDelete] = React.useState<SalaryComponentOutput | null>(null);

  const reload = React.useCallback(async (signal?: AbortSignal) => {
    try {
      const out = await salaryComponentApi.list(signal);
      if (signal?.aborted) return;
      setRules(out.items);
      setLoadError(null);
    } catch (err) {
      if (signal?.aborted) return;
      setLoadError(errorMessage(err, "Tidak dapat memuat aturan gaji."));
    }
  }, []);

  React.useEffect(() => {
    const ctrl = new AbortController();
    void reload(ctrl.signal);
    return () => ctrl.abort();
  }, [reload]);

  async function add() {
    const amt = Number.parseInt(amount || "0", 10);
    // Empty target on a bonus target = follow the daily target (0).
    const min = type === "BONUS_TARGET" ? Number.parseInt(target || "0", 10) : 0;
    const cups = Number.parseInt(minCups || "0", 10);
    const hrs = Number.parseInt(minHours || "0", 10);
    if (type === "OVERTIME_BONUS" && !(cups >= 1)) {
      setFormError("Isi minimal cup di jam lembur.");
      return;
    }
    if (hrs > 24) {
      setFormError("Jam kerja maksimal 24.");
      return;
    }
    if (!(amt > 0)) {
      setFormError("Isi nominal lebih dari 0.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const hasCups = type !== "BONUS_TARGET";
      const hasHours = type === "MEAL_ALLOWANCE" || type === "ATTENDANCE_BONUS";
      await salaryComponentApi.create({
        component_type: type,
        minimum_target: min,
        min_cups: hasCups ? cups : 0,
        min_hours: hasHours ? hrs : 0,
        amount: amt,
      });
      toast.success("Aturan ditambahkan");
      setTarget("");
      setMinCups("");
      setMinHours("");
      setAmount("");
      await reload();
    } catch (err) {
      setFormError(errorMessage(err, "Tidak dapat menambah aturan."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Aturan gaji</CardTitle>
        <CardDescription>
          Komisi per cup diatur di halaman Item dan varian. Di sini uang makan, kehadiran, bonus
          target, dan lembur.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loadError ? (
          <div
            role="alert"
            className="rounded-md bg-destructive/10 px-4 py-6 text-center text-sm text-destructive"
          >
            {loadError}
          </div>
        ) : rules === null ? (
          <Skeleton className="h-12 w-full" />
        ) : rules.length === 0 ? (
          <p className="rounded-md bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
            Belum ada aturan. Gaji hanya berisi komisi.
          </p>
        ) : (
          <ul className="divide-y rounded-md border">
            {rules.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm">{describe(c)}</span>
                <span className="flex items-center gap-2">
                  <span className="font-medium">{formatRupiah(c.amount)}</span>
                  {canManage ? (
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Hapus aturan"
                      onClick={() => setToDelete(c)}
                    >
                      <Trash2Icon aria-hidden />
                    </Button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        )}

        {canManage ? (
          <div className="space-y-3">
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="rule-type">Jenis</Label>
                <Select<string>
                  value={type}
                  onValueChange={(v) => v && setType(v as ComponentType)}
                  items={TYPES}
                >
                  <SelectTrigger id="rule-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {type === "BONUS_TARGET" ? (
                <div className="space-y-2">
                  <Label htmlFor="rule-target">Target (pcs)</Label>
                  <Input
                    id="rule-target"
                    inputMode="numeric"
                    placeholder="Target harian"
                    value={target}
                    onChange={(e) => setTarget(e.target.value.replace(/\D/g, ""))}
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="rule-cups">
                    {type === "OVERTIME_BONUS" ? "Min cup di jam lembur" : "Min cup"}
                  </Label>
                  <Input
                    id="rule-cups"
                    inputMode="numeric"
                    value={minCups}
                    onChange={(e) => setMinCups(e.target.value.replace(/\D/g, ""))}
                  />
                </div>
              )}
              {type === "MEAL_ALLOWANCE" || type === "ATTENDANCE_BONUS" ? (
                <div className="space-y-2">
                  <Label htmlFor="rule-hours">Min jam kerja</Label>
                  <Input
                    id="rule-hours"
                    inputMode="numeric"
                    value={minHours}
                    onChange={(e) => setMinHours(e.target.value.replace(/\D/g, ""))}
                  />
                </div>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="rule-amount">Nominal (Rp)</Label>
                <Input
                  id="rule-amount"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))}
                />
              </div>
            </div>
            <Button onClick={() => void add()} disabled={saving}>
              {saving ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Tambah aturan
            </Button>
            {formError ? <FieldError role="alert">{formError}</FieldError> : null}
          </div>
        ) : null}
      </CardContent>
      <ConfirmDeleteDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        name={toDelete ? describe(toDelete) : ""}
        onConfirm={async () => {
          if (!toDelete) return;
          try {
            toast.success(await salaryComponentApi.remove(toDelete.id));
            setToDelete(null);
            await reload();
          } catch (err) {
            toast.error(errorMessage(err, "Tidak dapat menghapus aturan."));
          }
        }}
      />
    </Card>
  );
}

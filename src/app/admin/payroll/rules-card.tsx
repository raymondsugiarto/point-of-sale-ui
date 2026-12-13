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
  { value: "BONUS_TARGET", label: "Bonus target (per sesi)" },
];

function describe(c: SalaryComponentOutput): string {
  return c.component_type === "MEAL_ALLOWANCE"
    ? "Uang makan per sesi"
    : `Bonus jika terjual ≥ ${c.minimum_target} pcs dalam satu sesi`;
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
    const min = type === "BONUS_TARGET" ? Number.parseInt(target || "0", 10) : 0;
    if (type === "BONUS_TARGET" && !(min >= 1)) {
      setFormError("Target minimal 1 pcs.");
      return;
    }
    if (!(amt > 0)) {
      setFormError("Isi nominal lebih dari 0.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await salaryComponentApi.create({ component_type: type, minimum_target: min, amount: amt });
      toast.success("Aturan ditambahkan");
      setTarget("");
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
          Komisi per item diatur di halaman Item. Di sini uang makan dan bonus target.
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
            <div className="grid gap-4 sm:grid-cols-3">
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
                    value={target}
                    onChange={(e) => setTarget(e.target.value.replace(/\D/g, ""))}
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

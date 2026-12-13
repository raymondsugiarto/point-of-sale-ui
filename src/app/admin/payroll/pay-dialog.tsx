"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { payrollApi, type PayrollOutput } from "@/lib/payroll-api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PayDialogProps {
  payroll: PayrollOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Record the total handed over so far; the remaining amount is recalculated by the server. */
export function PayDialog({ payroll, open, onOpenChange, onSaved }: PayDialogProps) {
  const [paid, setPaid] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open || !payroll) return;
    setPaid(String(payroll.paid_amount));
    setError(null);
  }, [open, payroll]);

  async function save() {
    if (!payroll) return;
    const amount = Number.parseInt(paid || "0", 10);
    if (!Number.isFinite(amount) || amount < 0) {
      setError("Jumlah harus berupa angka.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await payrollApi.update(payroll.id, { paid_amount: amount });
      toast.success("Pembayaran dicatat");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, "Tidak dapat mencatat pembayaran."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Catat pembayaran</DialogTitle>
          <DialogDescription>
            {payroll
              ? `${payroll.driver_name} · total gaji ${formatRupiah(payroll.total_salary)}`
              : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="pay-amount">Total sudah dibayar (Rp)</Label>
          <Input
            id="pay-amount"
            inputMode="numeric"
            value={paid}
            onChange={(e) => setPaid(e.target.value.replace(/\D/g, ""))}
          />
          {error ? <FieldError role="alert">{error}</FieldError> : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Batal
          </Button>
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

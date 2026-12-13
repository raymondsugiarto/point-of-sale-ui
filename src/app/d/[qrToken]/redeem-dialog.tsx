"use client";

import * as React from "react";
import { CheckCircle2Icon, Loader2Icon } from "lucide-react";
import { ApiError, errorMessage } from "@/lib/api";
import { customerApi, type CustomerRewardOutput } from "@/lib/customer-api";
import type { RedemptionOutput } from "@/lib/reward-api";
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

interface RedeemDialogProps {
  reward: CustomerRewardOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the redemption once points were spent, so the board shows the new balance. */
  onRedeemed: (redemption: RedemptionOutput) => void;
}

/** Confirms spending points on a reward, then shows the code to give the driver. */
export function RedeemDialog({ reward, open, onOpenChange, onRedeemed }: RedeemDialogProps) {
  const [done, setDone] = React.useState<RedemptionOutput | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setDone(null);
    setError(null);
  }, [open]);

  async function redeem() {
    if (!reward) return;
    setBusy(true);
    setError(null);
    try {
      const out = await customerApi.redeem(reward.id);
      setDone(out);
      onRedeemed(out);
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "CONFLICT"
          ? "Poin Anda tidak cukup untuk reward ini."
          : err instanceof ApiError && err.code === "VALIDATION_ERROR"
            ? "Reward ini sudah tidak tersedia."
            : errorMessage(err, "Tidak dapat menukar reward."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {done ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle2Icon className="size-5 text-primary" aria-hidden />
                Penukaran berhasil
              </DialogTitle>
              <DialogDescription>
                Tunjukkan kode ini ke driver untuk menerima {done.reward_name}.
              </DialogDescription>
            </DialogHeader>
            <p
              className="rounded-lg bg-accent py-4 text-center font-mono text-xl font-bold text-accent-foreground"
              aria-label="Kode penukaran"
            >
              {done.code}
            </p>
            {done.balance_after !== null ? (
              <p className="text-center text-sm text-muted-foreground">
                Sisa poin {done.balance_after.toLocaleString("id-ID")}
              </p>
            ) : null}
            <DialogFooter>
              <Button className="min-h-11" onClick={() => onOpenChange(false)}>
                Selesai
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Tukar reward?</DialogTitle>
              <DialogDescription>
                {reward
                  ? `${reward.name} seharga ${reward.points_cost.toLocaleString("id-ID")} poin. Poin langsung berkurang dan penukaran tidak bisa dibatalkan.`
                  : ""}
              </DialogDescription>
            </DialogHeader>
            {error ? <FieldError role="alert">{error}</FieldError> : null}
            <DialogFooter>
              <Button variant="outline" className="min-h-11" onClick={() => onOpenChange(false)}>
                Batal
              </Button>
              <Button className="min-h-11" onClick={() => void redeem()} disabled={busy}>
                {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
                Tukar sekarang
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

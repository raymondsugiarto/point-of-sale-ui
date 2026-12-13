"use client";

import * as React from "react";
import { CopyIcon, Loader2Icon, RefreshCwIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { driverApi, type DriverOutput } from "@/lib/driver-api";
import { formatDateTime } from "@/lib/format";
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

interface DriverQrDialogProps {
  driver: DriverOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called after the token was regenerated so the list reloads. */
  onChanged: () => void;
}

/** The driver's QR link, and regenerating it (the old link stops working at once). */
export function DriverQrDialog({ driver, open, onOpenChange, onChanged }: DriverQrDialogProps) {
  const [current, setCurrent] = React.useState<DriverOutput | null>(driver);
  const [confirming, setConfirming] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setCurrent(driver);
    setConfirming(false);
    setError(null);
  }, [open, driver]);

  const link = current && current.qr_token ? `${window.location.origin}/d/${current.qr_token}` : "";

  async function rotate() {
    if (!current) return;
    setBusy(true);
    setError(null);
    try {
      setCurrent(await driverApi.rotateQr(current.id));
      setConfirming(false);
      toast.success("QR baru dibuat");
      onChanged();
    } catch (err) {
      setError(errorMessage(err, "Tidak dapat membuat QR baru."));
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Tautan disalin");
    } catch {
      toast.error("Tidak dapat menyalin. Salin manual dari kolom.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>QR {current?.full_name}</DialogTitle>
          <DialogDescription>
            Pelanggan membuka tautan ini untuk memesan dari driver ini.
          </DialogDescription>
        </DialogHeader>
        {link ? (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input readOnly value={link} aria-label="Tautan QR" className="font-mono text-xs" />
              <Button
                variant="outline"
                size="icon"
                aria-label="Salin tautan"
                onClick={() => void copy()}
              >
                <CopyIcon aria-hidden />
              </Button>
            </div>
            {current?.qr_rotated_at ? (
              <p className="text-xs text-muted-foreground">
                Dibuat {formatDateTime(current.qr_rotated_at)}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="rounded-md bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
            Driver ini belum punya QR. Buat sekarang.
          </p>
        )}
        {confirming ? (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            Tautan lama langsung tidak berlaku, dan QR yang sudah dicetak harus diganti. Lanjutkan?
          </p>
        ) : null}
        {error ? <FieldError role="alert">{error}</FieldError> : null}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Tutup
          </Button>
          {confirming ? (
            <Button variant="destructive" onClick={() => void rotate()} disabled={busy}>
              {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Ya, buat baru
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={() => (link ? setConfirming(true) : void rotate())}
              disabled={busy}
            >
              <RefreshCwIcon aria-hidden />
              {link ? "Buat QR baru" : "Buat QR"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

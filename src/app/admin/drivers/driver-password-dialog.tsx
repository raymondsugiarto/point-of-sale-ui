"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { driverApi, type DriverOutput } from "@/lib/driver-api";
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
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

interface DriverPasswordDialogProps {
  driver: DriverOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Sets a new password for a driver (no current password needed). */
export function DriverPasswordDialog({ driver, open, onOpenChange }: DriverPasswordDialogProps) {
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setPassword("");
    setError(null);
  }, [open]);

  async function save() {
    if (!driver) return;
    if (password.length < 8) {
      setError("Minimal 8 karakter.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await driverApi.setPassword(driver.id, { password });
      toast.success("Password diganti");
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, "Tidak dapat mengganti password."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ganti password</DialogTitle>
          <DialogDescription>{driver?.full_name}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="driver-new-password">Password baru</Label>
          <PasswordInput
            id="driver-new-password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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

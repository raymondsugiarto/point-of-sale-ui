"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { organizationApi, type StaffOutput } from "@/lib/organization-api";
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

interface StaffPasswordDialogProps {
  organizationId: string;
  staff: StaffOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Sets a new password for both logins (email and phone) of a staff user; no current password needed. */
export function StaffPasswordDialog({
  organizationId,
  staff,
  open,
  onOpenChange,
}: StaffPasswordDialogProps) {
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setPassword("");
    setError(null);
  }, [open]);

  async function save() {
    if (!staff) return;
    if (password.length < 8) {
      setError("Minimal 8 karakter");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      toast.success(await organizationApi.updateStaff(organizationId, staff.id, { password }));
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, "Tidak dapat mengubah password."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ubah password {staff?.full_name}</DialogTitle>
          <DialogDescription>Berlaku untuk login email dan nomor telepon.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="staff-new-password">Password baru</Label>
          <PasswordInput
            id="staff-new-password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={!!error}
            aria-describedby="staff-new-password-error"
          />
          <FieldError id="staff-new-password-error">{error ?? undefined}</FieldError>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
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

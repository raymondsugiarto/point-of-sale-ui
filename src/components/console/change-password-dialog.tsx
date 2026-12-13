"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { authApi } from "@/lib/auth-api";
import { useAuth } from "@/components/auth-provider";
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

// Mirrors the backend ChangePasswordInput validate tags; the server is the source of truth.
const schema = z.object({
  current_password: z.string().min(1, "Password saat ini wajib diisi").max(72),
  new_password: z.string().min(8, "Minimal 8 karakter").max(72, "Maksimal 72 karakter"),
});
type Values = z.infer<typeof schema>;

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** The signed-in user changes their own password. */
export function ChangePasswordDialog({ open, onOpenChange }: ChangePasswordDialogProps) {
  const { console: scope } = useAuth();
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  React.useEffect(() => {
    if (!open) return;
    setFormError(null);
    reset({ current_password: "", new_password: "" });
  }, [open, reset]);

  async function onSubmit(values: Values) {
    setFormError(null);
    try {
      toast.success(await authApi.changePassword(scope, values));
      onOpenChange(false);
    } catch (err) {
      setFormError(errorMessage(err, "Tidak dapat mengubah password."));
      if (err instanceof ApiError && err.fieldMap.new_password) {
        setError("new_password", { message: err.fieldMap.new_password });
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ubah password</DialogTitle>
          <DialogDescription>
            Berlaku untuk login email dan nomor telepon. Sesi yang sedang aktif tetap berjalan.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="current_password">Password saat ini</Label>
            <PasswordInput
              id="current_password"
              autoComplete="current-password"
              aria-invalid={!!errors.current_password}
              aria-describedby="current_password-error"
              {...register("current_password")}
            />
            <FieldError id="current_password-error">{errors.current_password?.message}</FieldError>
          </div>
          <div className="space-y-2">
            <Label htmlFor="new_password">Password baru</Label>
            <PasswordInput
              id="new_password"
              autoComplete="new-password"
              aria-invalid={!!errors.new_password}
              aria-describedby="new_password-error"
              {...register("new_password")}
            />
            <FieldError id="new_password-error">{errors.new_password?.message}</FieldError>
          </div>
          {formError ? <FieldError role="alert">{formError}</FieldError> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

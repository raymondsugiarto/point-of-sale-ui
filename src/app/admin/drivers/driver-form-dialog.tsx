"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { driverApi, type DriverOutput } from "@/lib/driver-api";
import { normalizeIndonesianPhone } from "@/lib/phone";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { PasswordInput } from "@/components/ui/password-input";

// Mirrors the backend CreateDriverInput validate tags; the server is the source of truth.
const schema = z.object({
  full_name: z.string().trim().min(1, "Nama wajib diisi").max(255, "Maksimal 255 karakter"),
  display_name: z.string().trim().max(100, "Maksimal 100 karakter"),
  phone_number: z.string().trim(),
  email: z.string().trim().max(320, "Maksimal 320 karakter"),
  password: z.string(),
  is_active: z.boolean(),
});
type FormValues = z.infer<typeof schema>;
type Field = keyof FormValues;
const FIELDS: Field[] = ["full_name", "display_name", "phone_number", "email", "password"];

interface DriverFormDialogProps {
  /** null = create. */
  driver: DriverOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Adds a driver account (name, phone login, password) or edits the name, display name and status. */
export function DriverFormDialog({ driver, open, onOpenChange, onSaved }: DriverFormDialogProps) {
  const editing = driver !== null;
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: "",
      display_name: "",
      phone_number: "",
      email: "",
      password: "",
      is_active: true,
    },
  });

  // The form starts fresh each time the dialog opens.
  React.useEffect(() => {
    if (!open) return;
    setFormError(null);
    reset({
      full_name: driver?.full_name ?? "",
      display_name: driver?.display_name ?? "",
      phone_number: driver?.phone_number ?? "",
      email: driver?.email ?? "",
      password: "",
      is_active: driver?.is_active ?? true,
    });
  }, [open, driver, reset]);

  async function onSubmit(v: FormValues) {
    setFormError(null);
    try {
      if (driver) {
        await driverApi.update(driver.id, {
          full_name: v.full_name,
          display_name: v.display_name,
          is_active: v.is_active,
        });
      } else {
        const phone = normalizeIndonesianPhone(v.phone_number);
        if (!phone) {
          setError("phone_number", { message: "Nomor tidak valid (contoh 0812 3456 7890)" });
          return;
        }
        if (v.password.length < 8) {
          setError("password", { message: "Minimal 8 karakter" });
          return;
        }
        await driverApi.create({
          full_name: v.full_name,
          display_name: v.display_name || undefined,
          phone_number: phone,
          email: v.email || undefined,
          password: v.password,
        });
      }
      toast.success(editing ? "Driver disimpan" : "Driver ditambahkan");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONFLICT") {
        const field = err.message.includes("email") ? "email" : "phone_number";
        setError(field, { message: "Sudah dipakai di organisasi ini." });
        return;
      }
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        const field = FIELDS.find((f) => err.fieldMap[f]);
        if (field) {
          setError(field, { message: err.fieldMap[field] });
          return;
        }
      }
      setFormError(errorMessage(err, "Tidak dapat menyimpan driver."));
    }
  }

  const isActive = watch("is_active");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? "Ubah driver" : "Tambah driver"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Nomor telepon dan email tidak bisa diubah di sini."
              : "Driver masuk dengan nomor telepon (atau email) dan password ini."}
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="driver-name">Nama lengkap</Label>
              <Input
                id="driver-name"
                aria-invalid={!!errors.full_name}
                aria-describedby="driver-name-error"
                {...register("full_name")}
              />
              <FieldError id="driver-name-error">{errors.full_name?.message}</FieldError>
            </div>
            <div className="space-y-2">
              <Label htmlFor="driver-display">Nama tampil (opsional)</Label>
              <Input
                id="driver-display"
                aria-invalid={!!errors.display_name}
                aria-describedby="driver-display-error"
                {...register("display_name")}
              />
              <FieldError id="driver-display-error">{errors.display_name?.message}</FieldError>
            </div>
          </div>

          {!editing ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="driver-phone">Nomor telepon</Label>
                  <Input
                    id="driver-phone"
                    inputMode="tel"
                    aria-invalid={!!errors.phone_number}
                    aria-describedby="driver-phone-error"
                    {...register("phone_number")}
                  />
                  <FieldError id="driver-phone-error">{errors.phone_number?.message}</FieldError>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="driver-email">Email (opsional)</Label>
                  <Input
                    id="driver-email"
                    type="email"
                    aria-invalid={!!errors.email}
                    aria-describedby="driver-email-error"
                    {...register("email")}
                  />
                  <FieldError id="driver-email-error">{errors.email?.message}</FieldError>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="driver-password">Password</Label>
                <PasswordInput
                  id="driver-password"
                  autoComplete="new-password"
                  aria-invalid={!!errors.password}
                  aria-describedby="driver-password-error"
                  {...register("password")}
                />
                <FieldError id="driver-password-error">{errors.password?.message}</FieldError>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Checkbox
                id="driver-active"
                checked={isActive}
                onCheckedChange={(v) => setValue("is_active", v === true)}
              />
              <Label htmlFor="driver-active" className="font-normal">
                Aktif (bisa masuk dan menerima order)
              </Label>
            </div>
          )}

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

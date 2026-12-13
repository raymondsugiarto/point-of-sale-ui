"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2Icon, LockIcon, MailIcon, PhoneIcon, UserIcon, UserPlusIcon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { normalizeIndonesianPhone } from "@/lib/phone";
import { organizationApi, type StaffOutput } from "@/lib/organization-api";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

// Mirrors the backend CreateStaffInput validate tags; the server is the source of truth.
const schema = z.object({
  full_name: z.string().trim().min(1, "Nama wajib diisi").max(255, "Maksimal 255 karakter"),
  email: z.string().trim().min(1, "Email wajib diisi").email("Format email tidak valid").max(320),
  phone_number: z
    .string()
    .trim()
    .min(1, "Nomor telepon wajib diisi")
    .refine(
      (v) => normalizeIndonesianPhone(v) !== null,
      "Nomor tidak valid. Contoh: 0812 3456 7890",
    ),
  password: z.string().min(8, "Minimal 8 karakter").max(72, "Maksimal 72 karakter"),
});
type Values = z.infer<typeof schema>;

type Field = keyof Values;
const FIELDS: Field[] = ["full_name", "email", "phone_number", "password"];

interface StaffFormProps {
  organizationId: string;
  onCreated: (staff: StaffOutput) => void;
}

/** Adds a staff user (default role ADMIN) with an email login and a phone login sharing one password. */
export function StaffForm({ organizationId, onCreated }: StaffFormProps) {
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { full_name: "", email: "", phone_number: "", password: "" },
  });

  async function onSubmit(v: Values) {
    setFormError(null);
    try {
      const staff = await organizationApi.createStaff(organizationId, {
        ...v,
        phone_number: normalizeIndonesianPhone(v.phone_number) ?? v.phone_number,
      });
      toast.success(`${staff.full_name} ditambahkan`);
      reset();
      onCreated(staff);
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONFLICT") {
        const field: Field = /phone/i.test(err.message) ? "phone_number" : "email";
        setError(field, { message: err.message });
        return;
      }
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        const field = FIELDS.find((f) => err.fieldMap[f]);
        if (field) {
          setError(field, { message: err.fieldMap[field] });
          return;
        }
      }
      setFormError(errorMessage(err, "Tidak dapat menambah pengguna."));
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="staff-name">Nama lengkap</Label>
          <Input
            id="staff-name"
            startAdornment={<UserIcon aria-hidden />}
            aria-invalid={!!errors.full_name}
            aria-describedby="staff-name-error"
            {...register("full_name")}
          />
          <FieldError id="staff-name-error">{errors.full_name?.message}</FieldError>
        </div>
        <div className="space-y-2">
          <Label htmlFor="staff-email">Email</Label>
          <Input
            id="staff-email"
            type="email"
            autoComplete="off"
            startAdornment={<MailIcon aria-hidden />}
            aria-invalid={!!errors.email}
            aria-describedby="staff-email-error"
            {...register("email")}
          />
          <FieldError id="staff-email-error">{errors.email?.message}</FieldError>
        </div>
        <div className="space-y-2">
          <Label htmlFor="staff-phone">Nomor telepon</Label>
          <Input
            id="staff-phone"
            inputMode="tel"
            startAdornment={<PhoneIcon aria-hidden />}
            aria-invalid={!!errors.phone_number}
            aria-describedby="staff-phone-error"
            {...register("phone_number")}
          />
          <FieldError id="staff-phone-error">{errors.phone_number?.message}</FieldError>
        </div>
        <div className="space-y-2">
          <Label htmlFor="staff-password">Password</Label>
          <PasswordInput
            id="staff-password"
            autoComplete="new-password"
            startAdornment={<LockIcon aria-hidden />}
            aria-invalid={!!errors.password}
            aria-describedby="staff-password-error"
            {...register("password")}
          />
          <FieldError id="staff-password-error">{errors.password?.message}</FieldError>
        </div>
      </div>
      {formError ? <FieldError role="alert">{formError}</FieldError> : null}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? (
          <Loader2Icon className="animate-spin" aria-hidden />
        ) : (
          <UserPlusIcon aria-hidden />
        )}
        Tambah pengguna
      </Button>
    </form>
  );
}

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, LockIcon, PhoneIcon, StoreIcon, UserIcon } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, errorMessage } from "@/lib/api";
import { authApi, type SignUpOutput } from "@/lib/auth-api";
import { normalizeIndonesianPhone } from "@/lib/phone";

// Mirrors the backend sign-up input (POST /auth/sign-up).
const schema = z.object({
  business_name: z.string().trim().min(1, "Nama bisnis wajib diisi").max(255),
  full_name: z.string().trim().min(1, "Nama lengkap wajib diisi").max(255),
  phone: z
    .string()
    .trim()
    .min(1, "Nomor WhatsApp wajib diisi")
    .refine((v) => normalizeIndonesianPhone(v) !== null, "Nomor WhatsApp tidak valid"),
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter")
    .max(32, "Username maksimal 32 karakter")
    .regex(
      /^[a-z][a-z0-9._-]*$/,
      "Diawali huruf kecil; hanya huruf kecil, angka, titik, garis bawah, atau strip",
    ),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(72, "Password maksimal 72 karakter"),
});
type Values = z.infer<typeof schema>;
type Field = keyof Values;

const FIELDS: readonly Field[] = ["business_name", "full_name", "phone", "username", "password"];

interface SignUpFormProps {
  onDone: (out: SignUpOutput) => void;
}

export function SignUpForm({ onDone }: SignUpFormProps) {
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { business_name: "", full_name: "", phone: "", username: "", password: "" },
  });

  async function onSubmit(values: Values) {
    setFormError(null);
    try {
      onDone(await authApi.signUp(values));
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONFLICT") {
        const isPhone = err.message.toLowerCase().includes("phone");
        setError(isPhone ? "phone" : "username", {
          message: isPhone ? "Nomor ini sudah terdaftar" : "Username sudah dipakai",
        });
        return;
      }
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        for (const [field, message] of Object.entries(err.fieldMap)) {
          if ((FIELDS as readonly string[]).includes(field)) setError(field as Field, { message });
        }
        return;
      }
      if (err instanceof ApiError && err.status === 429) {
        setFormError("Terlalu banyak percobaan. Coba lagi satu jam lagi.");
        return;
      }
      setFormError(errorMessage(err, "Tidak dapat mendaftar."));
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="business_name">Nama Bisnis</Label>
        <Input
          id="business_name"
          autoComplete="organization"
          placeholder="Kopi Senja"
          startAdornment={<StoreIcon aria-hidden />}
          aria-invalid={!!errors.business_name}
          aria-describedby="business_name-error"
          {...register("business_name")}
        />
        <FieldError id="business_name-error">{errors.business_name?.message}</FieldError>
      </div>
      <div className="space-y-2">
        <Label htmlFor="full_name">Nama lengkap</Label>
        <Input
          id="full_name"
          autoComplete="name"
          startAdornment={<UserIcon aria-hidden />}
          aria-invalid={!!errors.full_name}
          aria-describedby="full_name-error"
          {...register("full_name")}
        />
        <FieldError id="full_name-error">{errors.full_name?.message}</FieldError>
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Nomor WhatsApp</Label>
        <Input
          id="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0812 3456 7890"
          startAdornment={<PhoneIcon aria-hidden />}
          aria-invalid={!!errors.phone}
          aria-describedby="phone-error"
          {...register("phone")}
        />
        <FieldError id="phone-error">{errors.phone?.message}</FieldError>
      </div>
      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          autoComplete="username"
          autoCapitalize="none"
          placeholder="kopi.senja"
          startAdornment={<UserIcon aria-hidden />}
          aria-invalid={!!errors.username}
          aria-describedby="username-error"
          {...register("username")}
        />
        <FieldError id="username-error">{errors.username?.message}</FieldError>
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          startAdornment={<LockIcon aria-hidden />}
          aria-invalid={!!errors.password}
          aria-describedby="password-error"
          {...register("password")}
        />
        <FieldError id="password-error">{errors.password?.message}</FieldError>
      </div>
      {formError ? <FieldError role="alert">{formError}</FieldError> : null}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Daftar
      </Button>
    </form>
  );
}

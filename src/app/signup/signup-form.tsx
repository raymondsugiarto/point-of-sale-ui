"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, PhoneIcon, UserIcon } from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, errorMessage } from "@/lib/api";
import { customerApi, writeCustomerToken, type CustomerOutput } from "@/lib/customer-api";
import { normalizeIndonesianPhone } from "@/lib/phone";

// Mirrors the backend SignUpCustomerInput; the API normalizes the phone the same way.
const schema = z.object({
  full_name: z.string().trim().min(1, "Nama wajib diisi").max(255),
  phone_number: z
    .string()
    .trim()
    .min(1, "Nomor WhatsApp wajib diisi")
    .refine((v) => normalizeIndonesianPhone(v) !== null, "Nomor WhatsApp tidak valid"),
});
type Values = z.infer<typeof schema>;

interface SignUpFormProps {
  onDone: (customer: CustomerOutput) => void;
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
    defaultValues: { full_name: "", phone_number: "" },
  });

  async function onSubmit(values: Values) {
    setFormError(null);
    try {
      const out = await customerApi.signUp(values);
      writeCustomerToken(out.token);
      onDone(out.customer);
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONFLICT") {
        setError("phone_number", { message: "Nomor ini sudah terdaftar" });
        return;
      }
      if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        for (const [field, message] of Object.entries(err.fieldMap)) {
          if (field === "full_name" || field === "phone_number") setError(field, { message });
        }
        return;
      }
      setFormError(errorMessage(err, "Tidak dapat mendaftar."));
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
        <Label htmlFor="phone_number">Nomor WhatsApp</Label>
        <Input
          id="phone_number"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0812 3456 7890"
          startAdornment={<PhoneIcon aria-hidden />}
          aria-invalid={!!errors.phone_number}
          aria-describedby="phone_number-error"
          {...register("phone_number")}
        />
        <FieldError id="phone_number-error">{errors.phone_number?.message}</FieldError>
      </div>
      {formError ? <FieldError role="alert">{formError}</FieldError> : null}
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
        Daftar
      </Button>
    </form>
  );
}

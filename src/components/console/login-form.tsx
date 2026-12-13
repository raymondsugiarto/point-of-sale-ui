"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2Icon, LockIcon, UserIcon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import type { LoginInput, LoginOutput } from "@/lib/auth-api";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";

// Mirrors the backend LoginInput; the username is an email or a phone number.
const schema = z.object({
  username: z.string().trim().min(1, "Email atau nomor telepon wajib diisi").max(320),
  password: z.string().min(1, "Password wajib diisi").max(72),
});
type Values = z.infer<typeof schema>;

interface LoginFormProps {
  /** Calls the console's sign-in endpoint. */
  submit: (input: LoginInput) => Promise<LoginOutput>;
  /** Where to go after sign-in when the URL has no `next`. */
  homeHref: string;
}

/** Sign-in form shared by both consoles. */
export function LoginForm({ submit, homeHref }: LoginFormProps) {
  const router = useRouter();
  const params = useSearchParams();
  const { token, setToken } = useAuth();
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { username: "", password: "" },
  });

  const next = params.get("next");
  const target = next?.startsWith("/") ? next : homeHref;

  // Already signed in (e.g. opened /login with a valid session).
  React.useEffect(() => {
    if (token) router.replace(target);
  }, [token, router, target]);

  async function onSubmit(values: Values) {
    setFormError(null);
    try {
      const out = await submit(values);
      setToken(out.token);
      toast.success(`Selamat datang, ${out.user.full_name || out.user.email}`);
      router.replace(target);
    } catch (err) {
      setFormError(errorMessage(err, "Tidak dapat masuk."));
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="username">Email atau nomor telepon</Label>
        <Input
          id="username"
          autoComplete="username"
          startAdornment={<UserIcon aria-hidden />}
          aria-invalid={!!errors.username}
          aria-describedby="username-error"
          {...register("username")}
        />
        <FieldError id="username-error">{errors.username?.message}</FieldError>
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          autoComplete="current-password"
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
        Masuk
      </Button>
    </form>
  );
}

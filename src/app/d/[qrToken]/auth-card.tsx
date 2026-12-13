"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { ApiError, errorMessage } from "@/lib/api";
import { customerApi, writeCustomerToken, type CustomerOutput } from "@/lib/customer-api";
import { normalizeIndonesianPhone } from "@/lib/phone";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Mode = "sign-in" | "sign-up";

interface AuthCardProps {
  onSignedIn: (customer: CustomerOutput) => void;
}

/** Sign in with a phone number, or register with a name and a phone number. No code is sent. */
export function AuthCard({ onSignedIn }: AuthCardProps) {
  const [mode, setMode] = React.useState<Mode>("sign-in");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const normalized = normalizeIndonesianPhone(phone);
    if (!normalized) {
      setError("Nomor HP tidak valid. Contoh: 0812 3456 7890");
      return;
    }
    if (mode === "sign-up" && !name.trim()) {
      setError("Nama wajib diisi.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const out =
        mode === "sign-up"
          ? await customerApi.signUp({ full_name: name.trim(), phone_number: normalized })
          : await customerApi.signIn({ phone_number: normalized });
      writeCustomerToken(out.token);
      onSignedIn(out.customer);
    } catch (err) {
      if (err instanceof ApiError && err.code === "NOT_FOUND" && mode === "sign-in") {
        setError("Nomor ini belum terdaftar. Daftar dulu, cukup nama dan nomor HP.");
        setMode("sign-up");
      } else if (err instanceof ApiError && err.code === "CONFLICT") {
        setError("Nomor ini sudah terdaftar. Silakan masuk.");
        setMode("sign-in");
      } else {
        setError(errorMessage(err, "Tidak dapat melanjutkan."));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Masuk atau daftar">
          {(
            [
              ["sign-in", "Masuk"],
              ["sign-up", "Daftar"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              type="button"
              variant={mode === value ? "default" : "outline"}
              aria-pressed={mode === value}
              className="min-h-11"
              onClick={() => {
                setMode(value);
                setError(null);
              }}
            >
              {label}
            </Button>
          ))}
        </div>

        <form noValidate onSubmit={(e) => void submit(e)} className="space-y-4">
          {mode === "sign-up" ? (
            <div className="space-y-2">
              <Label htmlFor="customer-name">Nama</Label>
              <Input
                id="customer-name"
                autoComplete="name"
                className="text-base"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="customer-phone">Nomor HP</Label>
            <Input
              id="customer-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0812 3456 7890"
              className="text-base"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          {error ? <FieldError role="alert">{error}</FieldError> : null}
          <Button type="submit" className="min-h-11 w-full" disabled={busy}>
            {busy ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            {mode === "sign-up" ? "Daftar" : "Masuk"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

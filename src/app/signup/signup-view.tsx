"use client";

import { CheckCircle2Icon, GiftIcon, MapPinIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { KasirBijakLogo } from "@/components/brand/kasirbijak-logo";
import type { SignUpOutput } from "@/lib/auth-api";
import { SignUpForm } from "./signup-form";

const PERKS = [
  { icon: MapPinIcon, text: "Atur jadwal dan lokasi driver" },
  { icon: SparklesIcon, text: "Pantau stok dan penjualan harian" },
  { icon: GiftIcon, text: "Beri poin dan reward untuk pelanggan" },
];

/** /signup: business-owner self-registration; creates a new organization and its first admin. */
export function SignUpView() {
  const [done, setDone] = React.useState<SignUpOutput | null>(null);

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1fr_1.1fr]">
      <aside className="hidden flex-col justify-center bg-primary px-14 text-primary-foreground lg:flex xl:px-20">
        <div className="max-w-md">
          <h2 className="text-4xl font-bold text-balance text-primary-foreground">
            Manage Today. Grow Tomorrow.
          </h2>
          <p className="mt-4 text-lg opacity-90">
            Daftarkan bisnis Anda, lalu kelola driver, stok, dan pelanggan dari satu tempat.
          </p>
          <ul className="mt-8 space-y-4">
            {PERKS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-foreground/15">
                  <Icon aria-hidden className="size-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main className="flex flex-col px-4 py-6 sm:px-8">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          <KasirBijakLogo className="text-xl" />
          {done ? (
            <div role="status" className="mt-8">
              <CheckCircle2Icon aria-hidden className="size-10 text-primary" />
              <h1 className="mt-4 text-2xl font-bold">Pendaftaran berhasil</h1>
              <p className="mt-1 text-muted-foreground">
                Selamat datang, {done.user.full_name}. Bisnis {done.organization.name} sudah
                terdaftar. Masuk dengan username {done.user.username}.
              </p>
              <Link
                href="/login"
                className="mt-6 inline-flex h-10 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Masuk sekarang
              </Link>
            </div>
          ) : (
            <>
              <h1 className="mt-8 text-2xl font-bold">Daftarkan bisnis Anda</h1>
              <p className="mt-1 text-muted-foreground">
                Isi data bisnis dan akun admin pertama Anda.
              </p>
              <div className="mt-6">
                <SignUpForm onDone={setDone} />
              </div>
              <p className="mt-6 text-sm text-muted-foreground">
                Sudah punya akun?{" "}
                <Link
                  href="/login"
                  className="font-medium text-primary underline-offset-4 hover:underline"
                >
                  Masuk di sini
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

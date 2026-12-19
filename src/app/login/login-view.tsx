"use client";

import Link from "next/link";
import { MapPinIcon, PackageCheckIcon, SparklesIcon } from "lucide-react";
import { KasirBijakLogo } from "@/components/brand/kasirbijak-logo";
import { LoginForm } from "@/components/console/login-form";
import { useBranding } from "@/hooks/use-branding";
import { authApi } from "@/lib/auth-api";

const PERKS = [
  { icon: PackageCheckIcon, text: "Stok dan penjualan harian tercatat rapi" },
  { icon: MapPinIcon, text: "Lokasi driver terlihat oleh pelanggan" },
  { icon: SparklesIcon, text: "Poin dan reward untuk pelanggan setia" },
];

/** /login: Admin Console sign-in (Admin Organisasi and drivers). */
export function LoginView() {
  const branding = useBranding();
  // On an organization's own domain its name replaces the KasirBijak wordmark.
  const org = branding.status === "ready" ? branding.organization : null;

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1fr_1.1fr]">
      <aside className="hidden flex-col justify-center bg-primary px-14 text-primary-foreground lg:flex xl:px-20">
        <div className="max-w-md">
          <h2 className="text-4xl font-bold text-balance text-primary-foreground">
            Manage Today. Grow Tomorrow.
          </h2>
          <p className="mt-4 text-lg opacity-90">
            Kelola item, stok, penjualan, dan pelanggan coffee cart Anda dalam satu tempat.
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
          <KasirBijakLogo name={org?.name} className="text-xl" />
          <h1 className="mt-8 text-2xl font-bold">Selamat datang kembali</h1>
          <p className="mt-1 text-muted-foreground">
            {org
              ? `Masuk ke ${org.name} untuk mulai bekerja hari ini.`
              : "Masuk untuk mulai bekerja hari ini."}
          </p>
          <div className="mt-6">
            <LoginForm submit={authApi.login} homeHref="/admin" />
          </div>
          <p className="mt-6 text-sm text-muted-foreground">
            Pelanggan baru?{" "}
            <Link
              href="/signup"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Daftar di sini
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

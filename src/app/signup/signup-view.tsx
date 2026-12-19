"use client";

import { CheckCircle2Icon, GiftIcon, MapPinIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { KasirBijakLogo } from "@/components/brand/kasirbijak-logo";
import { useBranding } from "@/hooks/use-branding";
import type { CustomerOutput } from "@/lib/customer-api";
import { SignUpForm } from "./signup-form";

const PERKS = [
  { icon: MapPinIcon, text: "Lihat lokasi driver hari ini dan besok" },
  { icon: SparklesIcon, text: "Kumpulkan poin di setiap pembelian" },
  { icon: GiftIcon, text: "Tukar poin dengan reward kopi gratis" },
];

/** /signup: customer self-registration (name + WhatsApp number) on an organization's own domain. */
export function SignUpView() {
  const branding = useBranding();
  const org = branding.status === "ready" ? branding.organization : null;
  const [done, setDone] = React.useState<CustomerOutput | null>(null);

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1fr_1.1fr]">
      <aside className="hidden flex-col justify-center bg-primary px-14 text-primary-foreground lg:flex xl:px-20">
        <div className="max-w-md">
          <h2 className="text-4xl font-bold text-balance text-primary-foreground">
            {org ? `Gabung di ${org.name}` : "Manage Today. Grow Tomorrow."}
          </h2>
          <p className="mt-4 text-lg opacity-90">
            Daftar sekali, lalu pesan kopi favorit dan kumpulkan poin dengan mudah.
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
          {done ? (
            <div role="status" className="mt-8">
              <CheckCircle2Icon aria-hidden className="size-10 text-primary" />
              <h1 className="mt-4 text-2xl font-bold">Pendaftaran berhasil</h1>
              <p className="mt-1 text-muted-foreground">
                Selamat datang, {done.full_name}. Nomor {done.phone_number} sudah terdaftar
                {org ? ` di ${org.name}` : ""}.
              </p>
            </div>
          ) : (
            <>
              <h1 className="mt-8 text-2xl font-bold">Daftar sebagai pelanggan</h1>
              <p className="mt-1 text-muted-foreground">
                {org
                  ? `Isi nama dan nomor WhatsApp untuk bergabung di ${org.name}.`
                  : "Isi nama dan nomor WhatsApp untuk bergabung."}
              </p>
              <div className="mt-6">
                <SignUpForm onDone={setDone} />
              </div>
              <p className="mt-6 text-sm text-muted-foreground">
                Staf atau driver?{" "}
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

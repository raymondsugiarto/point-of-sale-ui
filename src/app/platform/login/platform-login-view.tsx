"use client";

import { KasirBijakLogo } from "@/components/brand/kasirbijak-logo";
import { LoginForm } from "@/components/console/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { authApi } from "@/lib/auth-api";

/** /platform/login: Platform Console sign-in (platform employees only). */
export function PlatformLoginView() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-background p-4">
      <KasirBijakLogo subBrand="Platform" className="text-2xl" />
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle>Konsol platform</CardTitle>
          <CardDescription>
            Khusus tim platform untuk mengelola organisasi dan akses.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm submit={authApi.platformLogin} homeHref="/platform" />
        </CardContent>
      </Card>
    </div>
  );
}

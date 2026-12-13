"use client";

import { Loader2Icon } from "lucide-react";
import { ConsoleShell } from "@/components/console/console-shell";
import { useAuthGuard } from "@/components/use-auth-guard";
import type { Console } from "@/lib/api";
import { ADMIN_NAV, PLATFORM_NAV } from "@/lib/nav";

// Sidebar entries carry icon components, so they are chosen here on the client instead of being
// passed down from a server layout.
const CONSOLES = {
  admin: { nav: ADMIN_NAV, loginPath: "/login", homeHref: "/admin", subBrand: undefined },
  platform: {
    nav: PLATFORM_NAV,
    loginPath: "/platform/login",
    homeHref: "/platform",
    subBrand: "Platform",
  },
} as const;

interface ConsoleLayoutProps {
  console: Console;
  children: React.ReactNode;
}

/** Auth guard + shell of one console: a placeholder until the session is known, then the shell. */
export function ConsoleLayout({ console, children }: ConsoleLayoutProps) {
  const cfg = CONSOLES[console];
  const { hydrating, authenticated } = useAuthGuard(cfg.loginPath);

  if (hydrating || !authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2Icon className="size-6 animate-spin text-muted-foreground" aria-label="Memuat" />
      </div>
    );
  }
  return (
    <ConsoleShell
      nav={cfg.nav}
      loginPath={cfg.loginPath}
      homeHref={cfg.homeHref}
      subBrand={cfg.subBrand}
    >
      {children}
    </ConsoleShell>
  );
}

"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";

/**
 * Client-side auth guard: sends the visitor to `loginPath` when there is no token. Returns
 * `hydrating` so callers show a placeholder instead of flashing the protected shell.
 */
export function useAuthGuard(loginPath: string) {
  const { token, hydrating } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => {
    if (hydrating || token) return;
    router.replace(`${loginPath}?next=${encodeURIComponent(pathname)}`);
  }, [hydrating, token, pathname, router, loginPath]);

  return { hydrating, authenticated: !!token };
}

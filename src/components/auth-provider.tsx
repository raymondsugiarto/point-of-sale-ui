"use client";

import * as React from "react";
import { ApiError, readToken, writeToken, type Console } from "@/lib/api";
import { authApi, type MeOutput } from "@/lib/auth-api";
import { hasPermission } from "@/lib/permissions";

interface AuthState {
  console: Console;
  /** `null` when signed out. */
  token: string | null;
  /** True until localStorage has been read — avoids flashing the login screen. */
  hydrating: boolean;
  /** The signed-in user's profile; `null` while signed out or still loading. */
  user: MeOutput | null;
  /** True when the user holds one of codes; false while the profile loads. */
  can: (...codes: string[]) => boolean;
  setToken: (token: string | null) => void;
  signOut: () => void;
}

const AuthContext = React.createContext<AuthState | null>(null);

interface AuthProviderProps {
  /** Admin Console (organization users) or Platform Console (platform users): separate sessions. */
  console: Console;
  children: React.ReactNode;
}

export function AuthProvider({ console, children }: AuthProviderProps) {
  const [token, setTokenState] = React.useState<string | null>(null);
  const [hydrating, setHydrating] = React.useState(true);
  const [user, setUser] = React.useState<MeOutput | null>(null);

  React.useEffect(() => {
    setTokenState(readToken(console));
    setHydrating(false);
  }, [console]);

  const setToken = React.useCallback(
    (next: string | null) => {
      writeToken(console, next);
      setTokenState(next);
    },
    [console],
  );
  const signOut = React.useCallback(() => setToken(null), [setToken]);

  // The token only carries ids: load name, organization, roles and permissions per token.
  React.useEffect(() => {
    setUser(null);
    if (!token) return;
    const ctrl = new AbortController();
    authApi
      .me(console, ctrl.signal)
      .then(setUser)
      .catch((err: unknown) => {
        // The token expired or its user is gone: sign out so the guard sends them to the login page.
        if (err instanceof ApiError && err.status === 401) signOut();
      });
    return () => ctrl.abort();
  }, [token, console, signOut]);

  const can = React.useCallback((...codes: string[]) => hasPermission(user, ...codes), [user]);

  const value = React.useMemo<AuthState>(
    () => ({ console, token, hydrating, user, can, setToken, signOut }),
    [console, token, hydrating, user, can, setToken, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

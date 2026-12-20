"use client";

import * as React from "react";
import { authApi, type BrandingOrganization } from "@/lib/auth-api";

export type BrandingState =
  | { status: "loading" }
  /** organization is null on a domain that belongs to no organization. */
  | { status: "ready"; organization: BrandingOrganization | null };

// One request per page load: the domain cannot change without a reload.
let pending: Promise<BrandingOrganization | null> | null = null;
let resolved: BrandingState | null = null;

function loadBranding(): Promise<BrandingOrganization | null> {
  pending ??= authApi
    .branding()
    .then((out) => out.organization)
    // API unreachable: plain KasirBijak branding; the login form shows the real error.
    .catch(() => null)
    .then((organization) => {
      resolved = { status: "ready", organization };
      return organization;
    });
  return pending;
}

/** The organization whose own domain the browser is on (null = plain KasirBijak). */
export function useBranding(): BrandingState {
  const [state, setState] = React.useState<BrandingState>(resolved ?? { status: "loading" });
  React.useEffect(() => {
    if (state.status === "ready") return;
    let alive = true;
    void loadBranding().then((organization) => {
      if (alive) setState({ status: "ready", organization });
    });
    return () => {
      alive = false;
    };
  }, [state.status]);
  return state;
}

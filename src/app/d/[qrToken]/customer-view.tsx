"use client";

import * as React from "react";
import { QrCodeIcon } from "lucide-react";
import { ApiError, errorMessage } from "@/lib/api";
import {
  customerApi,
  readCustomerToken,
  writeCustomerToken,
  type CustomerOutput,
  type DriverInfoOutput,
} from "@/lib/customer-api";
import { KasirBijakLogo } from "@/components/brand/kasirbijak-logo";
import { Skeleton } from "@/components/ui/skeleton";
import { AuthCard } from "./auth-card";
import { Board } from "./board";

type State =
  | { kind: "loading" }
  | { kind: "invalid"; message: string }
  | { kind: "out"; driver: DriverInfoOutput }
  | { kind: "in"; driver: DriverInfoOutput; customer: CustomerOutput };

interface CustomerViewProps {
  /** The token of the QR the customer scanned (/d/<qrToken>). */
  qrToken: string;
}

/** The customer's page for one driver's QR: register or sign in with a phone number, then the board. */
export function CustomerView({ qrToken }: CustomerViewProps) {
  const [state, setState] = React.useState<State>({ kind: "loading" });

  React.useEffect(() => {
    const ctrl = new AbortController();
    (async () => {
      let driver: DriverInfoOutput;
      try {
        driver = await customerApi.driverInfo(qrToken, ctrl.signal);
      } catch (err) {
        if (ctrl.signal.aborted) return;
        setState({
          kind: "invalid",
          message:
            err instanceof ApiError && err.code === "NOT_FOUND"
              ? "QR ini tidak dikenali atau sudah tidak berlaku. Minta QR terbaru ke driver."
              : errorMessage(err, "Tidak dapat memuat halaman."),
        });
        return;
      }
      if (!readCustomerToken()) {
        setState({ kind: "out", driver });
        return;
      }
      try {
        const customer = await customerApi.me(ctrl.signal);
        if (!ctrl.signal.aborted) setState({ kind: "in", driver, customer });
      } catch (err) {
        if (ctrl.signal.aborted) return;
        // An expired or unknown session starts over from the sign-in form.
        if (err instanceof ApiError && err.status !== 0) writeCustomerToken(null);
        setState({ kind: "out", driver });
      }
    })();
    return () => ctrl.abort();
  }, [qrToken]);

  function signOut() {
    writeCustomerToken(null);
    setState((prev) => (prev.kind === "in" ? { kind: "out", driver: prev.driver } : prev));
  }

  if (state.kind === "loading") {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-10 w-40" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (state.kind === "invalid") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-accent">
          <QrCodeIcon className="size-7 text-primary" aria-hidden />
        </span>
        <p role="alert" className="text-sm text-muted-foreground">
          {state.message}
        </p>
      </div>
    );
  }
  if (state.kind === "out") {
    return (
      <div className="flex min-h-screen flex-col gap-6 p-4 pt-10">
        <KasirBijakLogo name={state.driver.organization_name} />
        <div>
          <h1 className="text-2xl font-semibold">Pesan kopi, ambil di lokasi driver.</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pesan dari {state.driver.driver_name}. Bayar saat pengambilan.
          </p>
        </div>
        <AuthCard
          onSignedIn={(customer) => setState({ kind: "in", driver: state.driver, customer })}
        />
      </div>
    );
  }
  return (
    <Board
      qrToken={qrToken}
      driver={state.driver}
      customer={state.customer}
      onCustomer={(customer) => setState({ ...state, customer })}
      onSignOut={signOut}
    />
  );
}

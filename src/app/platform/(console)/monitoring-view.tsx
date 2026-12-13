"use client";

import * as React from "react";
import Link from "next/link";
import { Building2Icon, CircleOffIcon, StoreIcon, UsersIcon, type LucideIcon } from "lucide-react";
import { errorMessage } from "@/lib/api";
import { organizationApi, type SummaryOutput } from "@/lib/organization-api";
import { useAuth } from "@/components/auth-provider";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type State =
  { kind: "loading" } | { kind: "ok"; summary: SummaryOutput } | { kind: "error"; message: string };

interface StatProps {
  title: string;
  value: number;
  helper?: string;
  icon: LucideIcon;
  tone?: "default" | "success" | "warning";
}

function Stat({ title, value, helper, icon: Icon, tone = "default" }: StatProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <span
          className={cn(
            "flex size-9 items-center justify-center rounded-full",
            tone === "default" && "bg-accent text-primary",
            tone === "success" && "bg-success/10 text-success",
            tone === "warning" && "bg-warning/10 text-warning",
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tabular-nums">{value.toLocaleString("id-ID")}</div>
        {helper ? <p className="text-sm text-muted-foreground">{helper}</p> : null}
      </CardContent>
    </Card>
  );
}

/** Platform Console home: the organizations and their staff across the platform. */
export function MonitoringView() {
  const { can } = useAuth();
  const [state, setState] = React.useState<State>({ kind: "loading" });

  React.useEffect(() => {
    const ctrl = new AbortController();
    organizationApi
      .summary(ctrl.signal)
      .then((summary) => setState({ kind: "ok", summary }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted)
          setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat ringkasan.") });
      });
    return () => ctrl.abort();
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Monitoring</h1>
          <p className="text-sm text-muted-foreground">
            Organisasi dan penggunanya di seluruh platform.
          </p>
        </div>
        {can("organization.read") ? (
          <Link href="/platform/organizations" className={buttonVariants({ variant: "outline" })}>
            <Building2Icon aria-hidden />
            Kelola organisasi
          </Link>
        ) : null}
      </div>

      {state.kind === "loading" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : state.kind === "error" ? (
        <div
          role="alert"
          className="rounded-md bg-destructive/10 px-4 py-6 text-center text-sm text-destructive"
        >
          {state.message}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat title="Organisasi" value={state.summary.organizations} icon={StoreIcon} />
          <Stat
            title="Aktif"
            value={state.summary.active_organizations}
            icon={Building2Icon}
            tone="success"
          />
          <Stat
            title="Nonaktif"
            value={state.summary.inactive_organizations}
            icon={CircleOffIcon}
            tone={state.summary.inactive_organizations > 0 ? "warning" : "default"}
          />
          <Stat
            title="Pengguna"
            value={state.summary.staff_users}
            helper="Admin Organisasi dan driver"
            icon={UsersIcon}
          />
        </div>
      )}
    </div>
  );
}

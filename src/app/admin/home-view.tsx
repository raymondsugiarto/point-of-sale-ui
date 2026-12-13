"use client";

import Link from "next/link";
import { HistoryIcon, ShieldCheckIcon } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DriverBoard } from "./driver-board";

const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Admin Organisasi",
  DRIVER: "Driver",
};

/**
 * The Admin Console home. Phase 0 shows who is signed in and what they may do; the day's numbers
 * (sales, stock, pending orders) arrive with the modules that produce them.
 */
export function HomeView() {
  const { user, can } = useAuth();

  if (!user) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Halo, {user.full_name || user.email}</h1>
        <p className="text-sm text-muted-foreground">
          {user.organization_name
            ? `${user.organization_name} · ${user.organization_timezone || "Asia/Jakarta"}`
            : "Konsol organisasi"}
        </p>
      </div>

      {user.roles.includes("DRIVER") && can("stock_session.manage") ? (
        <DriverBoard canSell={can("order.create")} />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheckIcon className="size-5 text-primary" aria-hidden />
            Akses Anda
          </CardTitle>
          <CardDescription>Menu yang tampil mengikuti peran dan izin akun ini.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {user.roles.length === 0 ? (
              <span className="text-sm text-muted-foreground">Belum ada peran.</span>
            ) : (
              user.roles.map((r) => (
                <Badge key={r} variant="info">
                  {ROLE_LABEL[r] ?? r}
                </Badge>
              ))
            )}
            <span className="text-sm text-muted-foreground">
              {user.permissions.length} izin aktif
            </span>
          </div>
          {can("activity_log.read") ? (
            <Link href="/admin/activity-logs" className={buttonVariants({ variant: "outline" })}>
              <HistoryIcon aria-hidden />
              Lihat log aktivitas
            </Link>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

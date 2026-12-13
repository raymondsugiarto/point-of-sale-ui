"use client";

import * as React from "react";
import Link from "next/link";
import { ShieldIcon } from "lucide-react";
import { errorMessage } from "@/lib/api";
import { accessApi, type RoleOutput } from "@/lib/access-api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// One state value per list: every list shows loading, empty and error states.
type ListState =
  { kind: "loading" } | { kind: "ok"; items: RoleOutput[] } | { kind: "error"; message: string };

export function RolesView() {
  const [state, setState] = React.useState<ListState>({ kind: "loading" });

  React.useEffect(() => {
    const ctrl = new AbortController();
    accessApi
      .listRoles({}, ctrl.signal)
      .then((out) => setState({ kind: "ok", items: out.items }))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted)
          setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat peran.") });
      });
    return () => ctrl.abort();
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Peran</h1>
        <p className="text-sm text-muted-foreground">
          ROOT untuk platform; ADMIN dan DRIVER dibuat otomatis untuk tiap organisasi.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Daftar peran</CardTitle>
          <CardDescription>
            {state.kind === "ok"
              ? `${state.items.length} peran`
              : "Peran dan izin yang diberikannya"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RolesTable state={state} />
        </CardContent>
      </Card>
    </div>
  );
}

function RolesTable({ state }: { state: ListState }) {
  if (state.kind === "loading") {
    return (
      <div className="space-y-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }
  if (state.kind === "error") {
    return (
      <div
        role="alert"
        className="rounded-md bg-destructive/10 px-4 py-6 text-center text-sm text-destructive"
      >
        {state.message}
      </div>
    );
  }
  if (state.items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-md border border-dashed py-12 text-center">
        <ShieldIcon className="size-8 text-muted-foreground" aria-hidden />
        <p className="text-sm text-muted-foreground">
          Belum ada peran. Jalankan <code>server seed access</code>.
        </p>
      </div>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Peran</TableHead>
          <TableHead>Organisasi</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Izin</TableHead>
          <TableHead className="text-right">Pengguna</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {state.items.map((r) => (
          <TableRow key={r.id}>
            <TableCell>
              <Link
                href={`/platform/roles/${r.id}`}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {r.name}
              </Link>
              {r.system ? (
                <Badge variant="secondary" className="ml-2">
                  Bawaan
                </Badge>
              ) : null}
            </TableCell>
            <TableCell className="text-muted-foreground">
              {r.organization_name || "Platform"}
            </TableCell>
            <TableCell>
              <Badge variant={r.status === "active" ? "success" : "secondary"}>
                {r.status === "active" ? "Aktif" : "Nonaktif"}
              </Badge>
            </TableCell>
            <TableCell className="text-right tabular-nums">{r.permission_count}</TableCell>
            <TableCell className="text-right tabular-nums">{r.user_count}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

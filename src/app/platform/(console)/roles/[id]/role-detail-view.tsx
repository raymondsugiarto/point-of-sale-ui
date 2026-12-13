"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeftIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { accessApi, moduleLabel, type PermissionOutput, type RoleOutput } from "@/lib/access-api";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

type State =
  | { kind: "loading" }
  | { kind: "ok"; role: RoleOutput; permissions: PermissionOutput[] }
  | { kind: "error"; message: string };

/** Permissions grouped by module, in catalogue order. */
function groupByModule(perms: PermissionOutput[]): [string, PermissionOutput[]][] {
  const groups = new Map<string, PermissionOutput[]>();
  for (const p of perms) groups.set(p.module, [...(groups.get(p.module) ?? []), p]);
  return [...groups.entries()];
}

export function RoleDetailView({ id }: { id: string }) {
  const { can } = useAuth();
  const [state, setState] = React.useState<State>({ kind: "loading" });
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    const ctrl = new AbortController();
    Promise.all([accessApi.getRole(id, ctrl.signal), accessApi.listPermissions({}, ctrl.signal)])
      .then(([role, perms]) => {
        // A role can only hold permissions of its own scope.
        const permissions = perms.items.filter(
          (p) => p.scope === role.scope && p.status === "active",
        );
        setSelected(new Set(role.permission_ids ?? []));
        setState({ kind: "ok", role, permissions });
      })
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted)
          setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat peran.") });
      });
    return () => ctrl.abort();
  }, [id]);

  function toggle(permissionId: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(permissionId);
      else next.delete(permissionId);
      return next;
    });
  }

  async function save() {
    setSaving(true);
    try {
      const role = await accessApi.setRolePermissions(id, [...selected]);
      setState((s) => (s.kind === "ok" ? { ...s, role } : s));
      toast.success("Izin peran disimpan");
    } catch (err) {
      toast.error(errorMessage(err, "Tidak dapat menyimpan izin."));
    } finally {
      setSaving(false);
    }
  }

  if (state.kind === "loading") return <Skeleton className="mx-auto h-64 max-w-5xl" />;
  if (state.kind === "error") {
    return (
      <div
        role="alert"
        className="mx-auto max-w-5xl rounded-md bg-destructive/10 px-4 py-6 text-center text-sm text-destructive"
      >
        {state.message}
      </div>
    );
  }

  const { role, permissions } = state;
  // ROOT always holds everything and built-in roles keep their grants.
  const editable = can("role.manage") && !role.system;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Link
        href="/platform/roles"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        Semua peran
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{role.name}</h1>
        {role.system ? <Badge variant="secondary">Bawaan</Badge> : null}
        <span className="text-sm text-muted-foreground">
          {role.organization_name || "Platform"}
        </span>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Izin</CardTitle>
          <CardDescription>
            {selected.size} dari {permissions.length} izin aktif.
            {role.system ? " Izin peran bawaan dikelola otomatis oleh seed." : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {groupByModule(permissions).map(([module, items]) => (
            <fieldset key={module} className="space-y-2">
              <legend className="text-sm font-semibold">{moduleLabel(module)}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {items.map((p) => (
                  <div key={p.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`perm-${p.id}`}
                      checked={selected.has(p.id)}
                      disabled={!editable}
                      onCheckedChange={(v) => toggle(p.id, v === true)}
                    />
                    <Label htmlFor={`perm-${p.id}`} className="font-mono text-sm font-normal">
                      {p.code}
                    </Label>
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
          {editable ? (
            <Button onClick={() => void save()} disabled={saving}>
              {saving ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Simpan izin
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

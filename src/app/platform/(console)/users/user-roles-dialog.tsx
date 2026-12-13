"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { accessApi, type AccessUserOutput, type RoleOutput } from "@/lib/access-api";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

interface UserRolesDialogProps {
  user: AccessUserOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/** Sets the roles a user holds: platform users pick platform roles, organization users their organization's roles. */
export function UserRolesDialog({ user, open, onOpenChange, onSaved }: UserRolesDialogProps) {
  const [roles, setRoles] = React.useState<RoleOutput[] | null>(null);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open || !user) return;
    setRoles(null);
    setError(null);
    setSelected(new Set(user.roles.map((r) => r.id)));
    const ctrl = new AbortController();
    accessApi
      .listRoles(
        user.organization_id ? { organization_id: user.organization_id } : { scope: "platform" },
        ctrl.signal,
      )
      .then((out) => setRoles(out.items.filter((r) => r.status === "active")))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(errorMessage(err, "Tidak dapat memuat peran."));
      });
    return () => ctrl.abort();
  }, [open, user]);

  function toggle(id: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function save() {
    if (!user) return;
    setSaving(true);
    setError(null);
    try {
      await accessApi.setUserRoles(user.id, [...selected]);
      toast.success("Peran pengguna disimpan");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err, "Tidak dapat menyimpan peran."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Peran {user?.full_name}</DialogTitle>
          <DialogDescription>{user?.organization_name || "Pengguna platform"}</DialogDescription>
        </DialogHeader>
        {roles === null && !error ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <div className="space-y-2">
            {(roles ?? []).map((r) => (
              <div key={r.id} className="flex items-center gap-2">
                <Checkbox
                  id={`role-${r.id}`}
                  checked={selected.has(r.id)}
                  onCheckedChange={(v) => toggle(r.id, v === true)}
                />
                <Label htmlFor={`role-${r.id}`} className="font-normal">
                  {r.name}
                </Label>
              </div>
            ))}
          </div>
        )}
        {error ? <FieldError role="alert">{error}</FieldError> : null}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Batal
          </Button>
          <Button onClick={() => void save()} disabled={saving || roles === null}>
            {saving ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

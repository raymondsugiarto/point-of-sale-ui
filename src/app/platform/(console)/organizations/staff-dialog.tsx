"use client";

import * as React from "react";
import { KeyRoundIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { organizationApi, type OrganizationOutput, type StaffOutput } from "@/lib/organization-api";
import { useAuth } from "@/components/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { StaffForm } from "./staff-form";
import { StaffPasswordDialog } from "./staff-password-dialog";

// One state value per list: every list shows loading, empty and error states.
type ListState =
  { kind: "loading" } | { kind: "ok"; items: StaffOutput[] } | { kind: "error"; message: string };

interface StaffDialogProps {
  organization: OrganizationOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** An organization's staff users (Admin Organisasi, drivers) and, with permission, a form to add one. */
export function StaffDialog({ organization, open, onOpenChange }: StaffDialogProps) {
  const { can } = useAuth();
  const orgId = organization?.id;
  const [state, setState] = React.useState<ListState>({ kind: "loading" });
  const [passwordOf, setPasswordOf] = React.useState<StaffOutput | null>(null);
  const [passwordOpen, setPasswordOpen] = React.useState(false);
  const [confirmId, setConfirmId] = React.useState<string | null>(null);

  const load = React.useCallback(
    async (signal?: AbortSignal) => {
      if (!orgId) return;
      try {
        const out = await organizationApi.listStaff(orgId, signal);
        if (!signal?.aborted) setState({ kind: "ok", items: out.items });
      } catch (err) {
        if (!signal?.aborted)
          setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat pengguna.") });
      }
    },
    [orgId],
  );

  React.useEffect(() => {
    if (!open || !orgId) return;
    setState({ kind: "loading" });
    setConfirmId(null);
    const ctrl = new AbortController();
    void load(ctrl.signal);
    return () => ctrl.abort();
  }, [open, orgId, load]);

  async function remove(staff: StaffOutput) {
    if (!orgId) return;
    try {
      toast.success(await organizationApi.removeStaff(orgId, staff.id));
      setConfirmId(null);
      void load();
    } catch (err) {
      toast.error(errorMessage(err, "Tidak dapat menghapus pengguna."));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Pengguna {organization?.name}</DialogTitle>
          <DialogDescription>
            Pengguna masuk di {organization?.origin || "domain organisasi"} dengan email atau nomor
            telepon.
          </DialogDescription>
        </DialogHeader>

        {state.kind === "loading" ? (
          <Skeleton className="h-24 w-full" />
        ) : state.kind === "error" ? (
          <p
            role="alert"
            className="rounded-md bg-destructive/10 px-4 py-4 text-sm text-destructive"
          >
            {state.message}
          </p>
        ) : state.items.length === 0 ? (
          <p className="rounded-md border border-dashed py-6 text-center text-sm text-muted-foreground">
            Belum ada pengguna. Pengguna pertama otomatis menjadi Admin Organisasi.
          </p>
        ) : (
          <ul className="divide-y rounded-md border">
            {state.items.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{u.full_name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {u.email} · {u.phone_number}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {u.last_login_at
                      ? `Terakhir masuk ${formatDateTime(u.last_login_at)}`
                      : "Belum pernah masuk"}
                  </p>
                </div>
                {u.roles.map((r) => (
                  <Badge key={r} variant="info">
                    {r}
                  </Badge>
                ))}
                <div className="flex items-center gap-1">
                  {can("organization_user.update") ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Ubah password ${u.full_name}`}
                      onClick={() => {
                        setPasswordOf(u);
                        setPasswordOpen(true);
                      }}
                    >
                      <KeyRoundIcon aria-hidden />
                    </Button>
                  ) : null}
                  {can("organization_user.delete") ? (
                    confirmId === u.id ? (
                      <>
                        <Button variant="destructive" size="sm" onClick={() => void remove(u)}>
                          Hapus
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setConfirmId(null)}>
                          Batal
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${u.full_name}`}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setConfirmId(u.id)}
                      >
                        <Trash2Icon aria-hidden />
                      </Button>
                    )
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}

        {orgId && can("organization_user.create") ? (
          <div className="space-y-3 border-t pt-4">
            <h3 className="text-sm font-semibold">Tambah pengguna</h3>
            <StaffForm organizationId={orgId} onCreated={() => void load()} />
          </div>
        ) : null}
      </DialogContent>

      {orgId ? (
        <StaffPasswordDialog
          organizationId={orgId}
          staff={passwordOf}
          open={passwordOpen}
          onOpenChange={setPasswordOpen}
        />
      ) : null}
    </Dialog>
  );
}

"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GlobeIcon, Loader2Icon, StoreIcon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import {
  organizationApi,
  type OrganizationOutput,
  type OrganizationStatus,
} from "@/lib/organization-api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TIMEZONES = [
  { value: "Asia/Jakarta", label: "WIB — Asia/Jakarta" },
  { value: "Asia/Makassar", label: "WITA — Asia/Makassar" },
  { value: "Asia/Jayapura", label: "WIT — Asia/Jayapura" },
];

const STATUSES: { value: OrganizationStatus; label: string }[] = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

// Mirrors the backend Create/UpdateOrganizationInput; the server is the source of truth.
const schema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(255, "Maksimal 255 karakter"),
  domain: z.string().trim().max(255, "Maksimal 255 karakter"),
  timezone: z.string().min(1),
  status: z.enum(["active", "inactive"]),
});
type Values = z.infer<typeof schema>;

interface OrganizationFormDialogProps {
  /** null = create. */
  organization: OrganizationOutput | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

/**
 * Adds an organization (name, own domain, time zone) or edits an existing one (also its status; an
 * empty domain removes it). A new organization gets its ADMIN and DRIVER roles; its first user is
 * added afterwards from the users dialog.
 */
export function OrganizationFormDialog({
  organization,
  open,
  onOpenChange,
  onSaved,
}: OrganizationFormDialogProps) {
  const editing = organization !== null;
  const [formError, setFormError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", domain: "", timezone: "Asia/Jakarta", status: "active" },
  });

  // The form starts fresh each time the dialog opens.
  React.useEffect(() => {
    if (!open) return;
    setFormError(null);
    reset({
      name: organization?.name ?? "",
      domain: organization?.origin ?? "",
      timezone: organization?.timezone || "Asia/Jakarta",
      status: organization?.status ?? "active",
    });
  }, [open, organization, reset]);

  async function onSubmit(v: Values) {
    setFormError(null);
    if (!editing && v.domain === "") {
      setError("domain", { message: "Domain wajib diisi. Contoh: kopi.contoh.id" });
      return;
    }
    try {
      if (organization) {
        await organizationApi.update(organization.id, {
          name: v.name,
          timezone: v.timezone,
          status: v.status,
          origin: v.domain,
        });
      } else {
        await organizationApi.create({ name: v.name, domain: v.domain, timezone: v.timezone });
      }
      toast.success(editing ? "Organisasi disimpan" : "Organisasi dibuat");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError && err.code === "CONFLICT") {
        setError("domain", { message: "Domain ini sudah dipakai organisasi lain." });
      } else if (err instanceof ApiError && err.code === "VALIDATION_ERROR") {
        const field = err.fieldMap.domain ? "domain" : err.fieldMap.timezone ? "timezone" : "name";
        setError(field, { message: err.fieldMap[field] ?? err.message });
      } else {
        setFormError(errorMessage(err, "Tidak dapat menyimpan organisasi."));
      }
    }
  }

  const timezone = watch("timezone");
  const status = watch("status");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Ubah organisasi" : "Tambah organisasi"}</DialogTitle>
          <DialogDescription>
            {editing
              ? "Nama, domain, zona waktu, dan status."
              : "Merchant baru dengan domain sendiri. Peran Admin dan Driver dibuat otomatis."}
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="org-name">Nama organisasi</Label>
            <Input
              id="org-name"
              startAdornment={<StoreIcon aria-hidden />}
              aria-invalid={!!errors.name}
              aria-describedby="org-name-error"
              {...register("name")}
            />
            <FieldError id="org-name-error">{errors.name?.message}</FieldError>
          </div>

          <div className="space-y-2">
            <Label htmlFor="org-domain">Domain</Label>
            <Input
              id="org-domain"
              placeholder="kopi.contoh.id"
              autoCapitalize="none"
              startAdornment={<GlobeIcon aria-hidden />}
              aria-invalid={!!errors.domain}
              aria-describedby="org-domain-error"
              {...register("domain")}
            />
            <FieldError id="org-domain-error">{errors.domain?.message}</FieldError>
          </div>

          <div className="space-y-2">
            <Label htmlFor="org-timezone">Zona waktu</Label>
            <Select<string>
              value={timezone}
              onValueChange={(v) => v && setValue("timezone", v)}
              items={TIMEZONES}
            >
              <SelectTrigger id="org-timezone">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {editing ? (
            <div className="space-y-2">
              <Label htmlFor="org-status">Status</Label>
              <Select<OrganizationStatus>
                value={status}
                onValueChange={(v) => v && setValue("status", v)}
                items={STATUSES}
              >
                <SelectTrigger id="org-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {formError ? <FieldError role="alert">{formError}</FieldError> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

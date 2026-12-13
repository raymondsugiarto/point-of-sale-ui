"use client";

import * as React from "react";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { ApiError, errorMessage } from "@/lib/api";
import { driverApi, type DriverOutput } from "@/lib/driver-api";
import { formatDate, formatRupiah } from "@/lib/format";
import { payrollApi, type PayrollPreviewOutput } from "@/lib/payroll-api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface RunCardProps {
  onSaved: () => void;
}

/** YYYY-MM-DD of a local date. */
function isoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Pick a driver and a period, see what is owed, then save the run and record what is handed over. */
export function RunCard({ onSaved }: RunCardProps) {
  const [drivers, setDrivers] = React.useState<DriverOutput[]>([]);
  const [driverId, setDriverId] = React.useState("");
  const [from, setFrom] = React.useState(() => {
    const now = new Date();
    return isoDate(new Date(now.getFullYear(), now.getMonth(), 1));
  });
  const [to, setTo] = React.useState(() => isoDate(new Date()));
  const [preview, setPreview] = React.useState<PayrollPreviewOutput | null>(null);
  const [paid, setPaid] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState<"preview" | "save" | null>(null);

  React.useEffect(() => {
    const ctrl = new AbortController();
    driverApi
      .list({ page_size: 100 }, ctrl.signal)
      .then((out) => setDrivers(out.items))
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(errorMessage(err, "Tidak dapat memuat daftar driver."));
      });
    return () => ctrl.abort();
  }, []);

  const driverItems = drivers.map((d) => ({ value: d.id, label: d.full_name }));

  async function calculate() {
    if (!driverId) {
      setError("Pilih driver dulu.");
      return;
    }
    setBusy("preview");
    setError(null);
    try {
      const out = await payrollApi.preview({ driver_id: driverId, date_from: from, date_to: to });
      setPreview(out);
      setPaid(String(out.total_salary));
    } catch (err) {
      setPreview(null);
      setError(errorMessage(err, "Tidak dapat menghitung gaji."));
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!preview) return;
    const amount = Number.parseInt(paid || "0", 10);
    if (!Number.isFinite(amount) || amount < 0) {
      setError("Jumlah dibayar harus berupa angka.");
      return;
    }
    setBusy("save");
    setError(null);
    try {
      await payrollApi.create({
        driver_id: driverId,
        date_from: from,
        date_to: to,
        paid_amount: amount,
        notes: notes.trim() || undefined,
      });
      toast.success("Gaji disimpan");
      setPreview(null);
      setNotes("");
      onSaved();
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === "CONFLICT"
          ? "Tidak ada sesi yang belum dibayar pada periode ini."
          : errorMessage(err, "Tidak dapat menyimpan gaji."),
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hitung gaji</CardTitle>
        <CardDescription>
          Hanya sesi selesai yang belum pernah dibayar yang dihitung.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="run-driver">Driver</Label>
            <Select<string>
              value={driverId}
              onValueChange={(v) => {
                setDriverId(v ?? "");
                setPreview(null);
              }}
              items={driverItems}
            >
              <SelectTrigger id="run-driver">
                <SelectValue placeholder="Pilih driver" />
              </SelectTrigger>
              <SelectContent>
                {driverItems.map((d) => (
                  <SelectItem key={d.value} value={d.value}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="run-from">Dari</Label>
            <Input
              id="run-from"
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPreview(null);
              }}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="run-to">Sampai</Label>
            <Input
              id="run-to"
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPreview(null);
              }}
            />
          </div>
        </div>
        <Button onClick={() => void calculate()} disabled={busy !== null}>
          {busy === "preview" ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          Hitung
        </Button>

        {preview ? (
          <div className="space-y-4">
            <PreviewTable preview={preview} />
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="run-paid">Dibayar sekarang (Rp)</Label>
                <Input
                  id="run-paid"
                  inputMode="numeric"
                  value={paid}
                  onChange={(e) => setPaid(e.target.value.replace(/\D/g, ""))}
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="run-notes">Catatan</Label>
                <Input
                  id="run-notes"
                  value={notes}
                  maxLength={500}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
            <Button onClick={() => void save()} disabled={busy !== null}>
              {busy === "save" ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
              Simpan gaji
            </Button>
          </div>
        ) : null}
        {error ? <FieldError role="alert">{error}</FieldError> : null}
      </CardContent>
    </Card>
  );
}

function PreviewTable({ preview }: { preview: PayrollPreviewOutput }) {
  if (preview.session_count === 0) {
    return (
      <p className="rounded-md bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
        Tidak ada sesi yang belum dibayar pada periode ini.
      </p>
    );
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Tanggal</TableHead>
          <TableHead className="text-right">Terjual</TableHead>
          <TableHead className="text-right">Komisi</TableHead>
          <TableHead className="text-right">Uang makan</TableHead>
          <TableHead className="text-right">Bonus</TableHead>
          <TableHead className="text-right">Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {preview.sessions.map((s) => (
          <TableRow key={s.stock_session_id}>
            <TableCell>{formatDate(s.session_date)}</TableCell>
            <TableCell className="text-right">{s.sold_qty}</TableCell>
            <TableCell className="text-right">{formatRupiah(s.commission)}</TableCell>
            <TableCell className="text-right">{formatRupiah(s.meal_allowance)}</TableCell>
            <TableCell className="text-right">{formatRupiah(s.bonus_target)}</TableCell>
            <TableCell className="text-right">{formatRupiah(s.total)}</TableCell>
          </TableRow>
        ))}
        <TableRow className="font-semibold">
          <TableCell>{preview.session_count} sesi</TableCell>
          <TableCell className="text-right">{preview.total_sold_qty}</TableCell>
          <TableCell className="text-right">{formatRupiah(preview.total_commission)}</TableCell>
          <TableCell className="text-right">{formatRupiah(preview.total_meal_allowance)}</TableCell>
          <TableCell className="text-right">{formatRupiah(preview.total_bonus_target)}</TableCell>
          <TableCell className="text-right">{formatRupiah(preview.total_salary)}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

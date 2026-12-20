import { formatDate, formatRupiah } from "@/lib/format";
import type { PayrollSessionOutput } from "@/lib/payroll-api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export interface PayrollTotals {
  session_count: number;
  total_sold_qty: number;
  total_commission: number;
  total_meal_allowance: number;
  total_attendance_bonus: number;
  total_bonus_target: number;
  total_overtime_bonus: number;
  total_salary: number;
  sessions: PayrollSessionOutput[];
}

function hours(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} j ${m} m` : `${h} j`;
}

/** Per-session breakdown: commission, meal allowance, attendance, target and overtime. */
export function PreviewTable({ preview }: { preview: PayrollTotals }) {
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
          <TableHead className="text-right">Jam kerja</TableHead>
          <TableHead className="text-right">Komisi</TableHead>
          <TableHead className="text-right">Uang makan</TableHead>
          <TableHead className="text-right">Kehadiran</TableHead>
          <TableHead className="text-right">Target</TableHead>
          <TableHead className="text-right">Lembur</TableHead>
          <TableHead className="text-right">Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {preview.sessions.map((s) => (
          <TableRow key={s.stock_session_id}>
            <TableCell>{formatDate(s.session_date)}</TableCell>
            <TableCell className="text-right">{s.sold_qty}</TableCell>
            <TableCell className="text-right">{hours(s.worked_minutes)}</TableCell>
            <TableCell className="text-right">{formatRupiah(s.commission)}</TableCell>
            <TableCell className="text-right">{formatRupiah(s.meal_allowance)}</TableCell>
            <TableCell className="text-right">{formatRupiah(s.attendance_bonus)}</TableCell>
            <TableCell className="text-right">{formatRupiah(s.bonus_target)}</TableCell>
            <TableCell className="text-right">
              {formatRupiah(s.overtime_bonus)}
              {s.overtime_qty > 0 ? (
                <span className="block text-xs text-muted-foreground">{s.overtime_qty} cup</span>
              ) : null}
            </TableCell>
            <TableCell className="text-right">{formatRupiah(s.total)}</TableCell>
          </TableRow>
        ))}
        <TableRow className="font-semibold">
          <TableCell>{preview.session_count} sesi</TableCell>
          <TableCell className="text-right">{preview.total_sold_qty}</TableCell>
          <TableCell />
          <TableCell className="text-right">{formatRupiah(preview.total_commission)}</TableCell>
          <TableCell className="text-right">{formatRupiah(preview.total_meal_allowance)}</TableCell>
          <TableCell className="text-right">
            {formatRupiah(preview.total_attendance_bonus)}
          </TableCell>
          <TableCell className="text-right">{formatRupiah(preview.total_bonus_target)}</TableCell>
          <TableCell className="text-right">{formatRupiah(preview.total_overtime_bonus)}</TableCell>
          <TableCell className="text-right">{formatRupiah(preview.total_salary)}</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

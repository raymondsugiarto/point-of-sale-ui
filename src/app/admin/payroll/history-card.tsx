"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { errorMessage, type PaginationOutput } from "@/lib/api";
import { formatDate, formatRupiah } from "@/lib/format";
import { payrollApi, type PayrollOutput } from "@/lib/payroll-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { PayDialog } from "./pay-dialog";

const PAGE_SIZE = 10;

type ListState =
  | { kind: "loading" }
  | { kind: "ok"; items: PayrollOutput[]; pagination: PaginationOutput }
  | { kind: "error"; message: string };

interface HistoryCardProps {
  canManage: boolean;
  /** Changes when a new run is saved elsewhere on the page, to reload the list. */
  version: number;
}

export function HistoryCard({ canManage, version }: HistoryCardProps) {
  const [page, setPage] = React.useState(1);
  const [state, setState] = React.useState<ListState>({ kind: "loading" });
  const [target, setTarget] = React.useState<PayrollOutput | null>(null);
  const [open, setOpen] = React.useState(false);

  const abortRef = React.useRef<AbortController | null>(null);
  const fetchList = React.useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setState((prev) => (prev.kind === "ok" ? prev : { kind: "loading" }));
    try {
      const out = await payrollApi.list({ page, page_size: PAGE_SIZE }, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setState({ kind: "ok", items: out.items, pagination: out.pagination });
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat riwayat gaji.") });
    }
  }, [page]);

  React.useEffect(() => {
    void fetchList();
    return () => abortRef.current?.abort();
  }, [fetchList, version]);

  const pagination = state.kind === "ok" ? state.pagination : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Riwayat gaji</CardTitle>
        <CardDescription>
          {pagination ? `${pagination.total_items} pembayaran` : "Terbaru di atas"}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {state.kind === "loading" ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : state.kind === "error" ? (
          <div
            role="alert"
            className="rounded-md bg-destructive/10 px-4 py-6 text-center text-sm text-destructive"
          >
            {state.message}
          </div>
        ) : state.items.length === 0 ? (
          <p className="rounded-md bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
            Belum ada gaji yang disimpan.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Driver</TableHead>
                <TableHead>Periode</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Dibayar</TableHead>
                <TableHead>Sisa</TableHead>
                {canManage ? <TableHead className="w-28" /> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {state.items.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.driver_name}</TableCell>
                  <TableCell>
                    {formatDate(p.date_from)} – {formatDate(p.date_to)}
                    <span className="block text-xs text-muted-foreground">
                      {p.session_count} sesi
                    </span>
                  </TableCell>
                  <TableCell className="text-right">{formatRupiah(p.total_salary)}</TableCell>
                  <TableCell className="text-right">{formatRupiah(p.paid_amount)}</TableCell>
                  <TableCell>
                    {p.remaining_amount > 0 ? (
                      <Badge variant="outline">{formatRupiah(p.remaining_amount)}</Badge>
                    ) : (
                      <Badge>Lunas</Badge>
                    )}
                  </TableCell>
                  {canManage ? (
                    <TableCell>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setTarget(p);
                          setOpen(true);
                        }}
                      >
                        Catat bayar
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {pagination && pagination.total_pages > 1 ? (
          <div className="flex items-center justify-between gap-4 pt-2">
            <p className="text-sm text-muted-foreground">
              Halaman {pagination.page} dari {pagination.total_pages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p - 1)}
                disabled={pagination.page <= 1}
              >
                <ChevronLeftIcon aria-hidden />
                Sebelumnya
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={pagination.page >= pagination.total_pages}
              >
                Berikutnya
                <ChevronRightIcon aria-hidden />
              </Button>
            </div>
          </div>
        ) : null}
      </CardContent>
      <PayDialog
        payroll={target}
        open={open}
        onOpenChange={setOpen}
        onSaved={() => void fetchList()}
      />
    </Card>
  );
}

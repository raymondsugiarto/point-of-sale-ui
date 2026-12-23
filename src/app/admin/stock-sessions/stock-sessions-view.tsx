"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon, PlayIcon, XIcon } from "lucide-react";
import { errorMessage } from "@/lib/api";
import { driverApi, type DriverOutput } from "@/lib/driver-api";
import {
  stockSessionApi,
  type StockSessionOutput,
  type StockSessionStatus,
} from "@/lib/stock-session-api";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SessionDetailDialog } from "@/components/stock-session/session-detail-dialog";
import { StartSessionDialog } from "@/components/stock-session/start-session-dialog";
import { monthRange } from "./month-range";
import { SessionsTable, type ListState } from "./sessions-table";

const PAGE_SIZE = 10;
const ALL_DRIVERS = "all";
const FILTERS: { value: StockSessionStatus | undefined; label: string }[] = [
  { value: undefined, label: "Semua" },
  { value: "OPEN", label: "Berjalan" },
  { value: "CLOSED", label: "Selesai" },
];

export function StockSessionsView() {
  const { user, can } = useAuth();
  // Start Shift is for drivers: the API only lets a DRIVER (or an admin naming one) open a session.
  const isDriver = user?.roles.includes("DRIVER") ?? false;
  const canAll = can("stock_session.manage_all");
  const canManage = can("stock_session.manage");
  const [status, setStatus] = React.useState<StockSessionStatus | undefined>(undefined);
  const [driverId, setDriverId] = React.useState(ALL_DRIVERS);
  const [month, setMonth] = React.useState("");
  const [drivers, setDrivers] = React.useState<DriverOutput[]>([]);
  const [page, setPage] = React.useState(1);
  const [state, setState] = React.useState<ListState>({ kind: "loading" });
  const [startOpen, setStartOpen] = React.useState(false);
  const [detail, setDetail] = React.useState<StockSessionOutput | null>(null);
  const [detailOpen, setDetailOpen] = React.useState(false);

  React.useEffect(() => {
    if (!canAll) return;
    const ctrl = new AbortController();
    driverApi
      .list({ page_size: 100 }, ctrl.signal)
      .then((out) => setDrivers(out.items))
      .catch(() => {
        if (!ctrl.signal.aborted) setDrivers([]);
      });
    return () => ctrl.abort();
  }, [canAll]);

  // Abort the previous request so a slow old response can't overwrite a newer one.
  const abortRef = React.useRef<AbortController | null>(null);
  const fetchList = React.useCallback(async () => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setState((prev) => (prev.kind === "ok" ? prev : { kind: "loading" }));
    const range = monthRange(month);
    try {
      const out = await stockSessionApi.list(
        {
          page,
          page_size: PAGE_SIZE,
          status,
          driver_id: canAll && driverId !== ALL_DRIVERS ? driverId : undefined,
          ...range,
        },
        ctrl.signal,
      );
      if (ctrl.signal.aborted) return;
      setState({ kind: "ok", items: out.items, pagination: out.pagination });
    } catch (err) {
      if (ctrl.signal.aborted) return;
      setState({ kind: "error", message: errorMessage(err, "Tidak dapat memuat sesi stok.") });
    }
  }, [page, status, canAll, driverId, month]);

  React.useEffect(() => {
    void fetchList();
    return () => abortRef.current?.abort();
  }, [fetchList]);

  const pagination = state.kind === "ok" ? state.pagination : null;
  const driverItems = [
    { value: ALL_DRIVERS, label: "Semua driver" },
    ...drivers.map((d) => ({ value: d.id, label: d.full_name })),
  ];
  const hasFilter = (canAll && driverId !== ALL_DRIVERS) || month !== "";

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Sesi stok</h1>
        <p className="text-sm text-muted-foreground">
          Barang yang dibawa driver tiap hari, dan yang kembali.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Daftar sesi</CardTitle>
            <CardDescription>
              {pagination ? `${pagination.total_items} sesi` : "Terbaru di atas"}
            </CardDescription>
          </div>
          {canManage && (isDriver || canAll) ? (
            <Button onClick={() => setStartOpen(true)}>
              <PlayIcon aria-hidden />
              Mulai shift
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status">
              {FILTERS.map((f) => (
                <Button
                  key={f.label}
                  size="sm"
                  variant={status === f.value ? "default" : "outline"}
                  aria-pressed={status === f.value}
                  onClick={() => {
                    setStatus(f.value);
                    setPage(1);
                  }}
                >
                  {f.label}
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              {canAll ? (
                <div className="w-52 space-y-1.5">
                  <Label htmlFor="session-filter-driver">Driver</Label>
                  <Select<string>
                    value={driverId}
                    onValueChange={(v) => {
                      setDriverId(v ?? ALL_DRIVERS);
                      setPage(1);
                    }}
                    items={driverItems}
                  >
                    <SelectTrigger id="session-filter-driver">
                      <SelectValue placeholder="Semua driver" />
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
              ) : null}

              <div className="w-44 space-y-1.5">
                <Label htmlFor="session-filter-month">Bulan</Label>
                <Input
                  id="session-filter-month"
                  type="month"
                  value={month}
                  onChange={(e) => {
                    setMonth(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              {hasFilter ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-10"
                  onClick={() => {
                    setDriverId(ALL_DRIVERS);
                    setMonth("");
                    setPage(1);
                  }}
                >
                  <XIcon aria-hidden />
                  Reset filter
                </Button>
              ) : null}
            </div>
          </div>

          <SessionsTable
            state={state}
            onOpen={(s) => {
              setDetail(s);
              setDetailOpen(true);
            }}
          />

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
      </Card>

      <StartSessionDialog
        open={startOpen}
        onOpenChange={setStartOpen}
        pickDriver={canAll}
        onSaved={() => void fetchList()}
      />
      <SessionDetailDialog
        session={detail}
        canManage={canManage}
        canSell={can("order.create")}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onChanged={() => void fetchList()}
      />
    </div>
  );
}

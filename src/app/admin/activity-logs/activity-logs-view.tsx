"use client";

import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon, HistoryIcon, SearchIcon } from "lucide-react";
import { errorMessage, type PaginationOutput } from "@/lib/api";
import {
  actionMeta,
  activityLogApi,
  fieldLabel,
  type ActivityLogOutput,
} from "@/lib/activity-log-api";
import { formatDateTime } from "@/lib/format";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const PAGE_SIZE = 20;

// One state value per list: every list shows loading, empty and error states.
type ListState =
  | { kind: "loading" }
  | { kind: "ok"; items: ActivityLogOutput[]; pagination: PaginationOutput }
  | { kind: "error"; message: string };

export function ActivityLogsView() {
  const [search, setSearch] = React.useState("");
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [page, setPage] = React.useState(1);
  const [state, setState] = React.useState<ListState>({ kind: "loading" });

  // A new search starts from page 1.
  React.useEffect(() => setPage(1), [debouncedSearch]);

  // Abort the previous request so a slow old response can't overwrite a newer one.
  const abortRef = React.useRef<AbortController | null>(null);
  React.useEffect(() => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setState((prev) => (prev.kind === "ok" ? prev : { kind: "loading" }));
    activityLogApi
      .list({ page, page_size: PAGE_SIZE, search: debouncedSearch }, ctrl.signal)
      .then((out) => {
        if (!ctrl.signal.aborted)
          setState({ kind: "ok", items: out.items, pagination: out.pagination });
      })
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted)
          setState({
            kind: "error",
            message: errorMessage(err, "Tidak dapat memuat log aktivitas."),
          });
      });
    return () => ctrl.abort();
  }, [page, debouncedSearch]);

  const pagination = state.kind === "ok" ? state.pagination : null;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Log aktivitas</h1>
        <p className="text-sm text-muted-foreground">
          Riwayat perubahan data oleh pengguna organisasi.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Riwayat</CardTitle>
          <CardDescription>
            {pagination
              ? `${pagination.total_items} catatan`
              : "Cari nama item, reward, atau customer"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-sm">
            <Input
              startAdornment={<SearchIcon aria-hidden />}
              placeholder="Cari…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Cari log aktivitas"
            />
          </div>

          <LogTable state={state} />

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
    </div>
  );
}

function LogTable({ state }: { state: ListState }) {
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
      <div className="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed py-12 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-accent">
          <HistoryIcon className="size-6 text-primary" aria-hidden />
        </span>
        <p className="text-sm text-muted-foreground">
          Perubahan item, poin, dan reward akan tercatat di sini.
        </p>
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Waktu</TableHead>
          <TableHead>Pengguna</TableHead>
          <TableHead>Aksi</TableHead>
          <TableHead>Data</TableHead>
          <TableHead>Perubahan</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {state.items.map((e) => {
          const meta = actionMeta(e.action);
          return (
            <TableRow key={e.id} className="align-top">
              <TableCell className="whitespace-nowrap text-muted-foreground">
                {formatDateTime(e.created_at)}
              </TableCell>
              <TableCell className="font-medium">
                {e.user_name || <span className="text-muted-foreground">Pengguna dihapus</span>}
              </TableCell>
              <TableCell>
                <Badge variant={meta.variant}>{meta.label}</Badge>
              </TableCell>
              <TableCell>{e.entity_label || "—"}</TableCell>
              <TableCell>
                {e.changes.length === 0 ? (
                  <span className="text-muted-foreground">—</span>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {e.changes.map((c) => (
                      <li key={c.field}>
                        <span className="text-muted-foreground">{fieldLabel(c.field)}: </span>
                        {c.before || "—"} → <span className="font-medium">{c.after || "—"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}

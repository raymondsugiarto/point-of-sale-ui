"use client";

import { KeyRoundIcon, PencilIcon, QrCodeIcon, TrashIcon, TruckIcon } from "lucide-react";
import type { PaginationOutput } from "@/lib/api";
import type { DriverOutput } from "@/lib/driver-api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
export type ListState =
  | { kind: "loading" }
  | { kind: "ok"; items: DriverOutput[]; pagination: PaginationOutput }
  | { kind: "error"; message: string };

interface DriversTableProps {
  state: ListState;
  canManage: boolean;
  canQr: boolean;
  onEdit: (d: DriverOutput) => void;
  onPassword: (d: DriverOutput) => void;
  onQr: (d: DriverOutput) => void;
  onDelete: (d: DriverOutput) => void;
}

export function DriversTable({
  state,
  canManage,
  canQr,
  onEdit,
  onPassword,
  onQr,
  onDelete,
}: DriversTableProps) {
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
          <TruckIcon className="size-6 text-primary" aria-hidden />
        </span>
        <div>
          <p className="font-semibold">Belum ada driver</p>
          <p className="text-sm text-muted-foreground">Klik “Tambah driver” untuk mulai.</p>
        </div>
      </div>
    );
  }

  const showActions = canManage || canQr;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Driver</TableHead>
          <TableHead>Kontak</TableHead>
          <TableHead>Status</TableHead>
          {showActions ? <TableHead className="w-px text-right">Aksi</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {state.items.map((d) => (
          <TableRow key={d.id}>
            <TableCell>
              <div className="font-medium">{d.full_name}</div>
              {d.display_name ? (
                <div className="text-xs text-muted-foreground">Tampil: {d.display_name}</div>
              ) : null}
            </TableCell>
            <TableCell className="text-muted-foreground">
              <div>{d.phone_number}</div>
              {d.email ? <div className="text-xs">{d.email}</div> : null}
            </TableCell>
            <TableCell>
              <Badge variant={d.is_active ? "success" : "secondary"}>
                {d.is_active ? "Aktif" : "Nonaktif"}
              </Badge>
            </TableCell>
            {showActions ? (
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  {canQr ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`QR ${d.full_name}`}
                      onClick={() => onQr(d)}
                    >
                      <QrCodeIcon aria-hidden />
                    </Button>
                  ) : null}
                  {canManage ? (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Ubah ${d.full_name}`}
                        onClick={() => onEdit(d)}
                      >
                        <PencilIcon aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Ganti password ${d.full_name}`}
                        onClick={() => onPassword(d)}
                      >
                        <KeyRoundIcon aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${d.full_name}`}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => onDelete(d)}
                      >
                        <TrashIcon aria-hidden />
                      </Button>
                    </>
                  ) : null}
                </div>
              </TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

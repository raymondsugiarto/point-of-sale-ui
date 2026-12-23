"use client";

import * as React from "react";
import { formatRupiah } from "@/lib/format";
import { sortItems } from "@/lib/item-sort";
import { useItemView } from "@/hooks/use-item-view";
import { ItemViewToolbar } from "./item-view-toolbar";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { rowTotal, type CloseGroup } from "./close-lines";

interface CloseItemsListProps {
  groups: CloseGroup[];
  /** The driver (or admin) may type the sold totals: the session is open and they manage it. */
  editable: boolean;
  isOpen: boolean;
  /** Typed totals by row key. */
  sold: Record<string, string>;
  onSold: (key: string, value: string) => void;
}

/** The carried items of a session: what was carried and sold, and while open the sold totals to type. */
export function CloseItemsList({ groups, editable, isOpen, sold, onSold }: CloseItemsListProps) {
  const view = useItemView();
  const shown = React.useMemo(
    () =>
      sortItems(groups, view.sort, (g) => ({
        name: g.item.item_name,
        price: g.item.price,
        qty: g.item.out_qty,
        order: g.sortOrder,
      })),
    [groups, view.sort],
  );

  return (
    <div className="space-y-2">
      <ItemViewToolbar
        sort={view.sort}
        layout={view.layout}
        onSort={view.setSort}
        onLayout={view.setLayout}
        withQty
      />
      {view.layout === "grid" ? (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {shown.map(({ item, rows }) => {
            const total = rows.reduce((sum, r) => sum + rowTotal(r, sold), 0);
            return (
              <li key={item.item_id} className="space-y-2 rounded-md border px-3 py-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{item.item_name}</p>
                    <p className="text-xs text-muted-foreground">
                      Dibawa {item.out_qty} · Tercatat terjual {item.sold_qty} ·{" "}
                      {formatRupiah(item.price)}
                    </p>
                  </div>
                  <span className="shrink-0 text-right text-sm text-muted-foreground tabular-nums">
                    {editable ? (
                      <>Kembali {item.out_qty - total}</>
                    ) : (
                      <>
                        Kembali {item.return_qty}
                        {!isOpen && item.variance_qty !== 0 ? (
                          <span className="block text-destructive">
                            Selisih {item.variance_qty}
                          </span>
                        ) : null}
                      </>
                    )}
                  </span>
                </div>
                {rows
                  .filter((r) => r.label !== "" || editable)
                  .map((r) => (
                    <div key={r.key} className="flex items-center justify-between gap-3 pl-3">
                      <span className="min-w-0 truncate text-sm text-muted-foreground">
                        {r.label || "Terjual"}
                      </span>
                      {editable && !r.fixed ? (
                        <Input
                          inputMode="numeric"
                          placeholder={String(r.recorded)}
                          aria-label={`Jumlah terjual ${item.item_name} ${r.label}`.trim()}
                          className="w-24 text-right text-base sm:text-sm"
                          value={sold[r.key] ?? ""}
                          onChange={(e) => onSold(r.key, e.target.value.replace(/\D/g, ""))}
                        />
                      ) : (
                        <span className="text-sm tabular-nums">{r.recorded}</span>
                      )}
                    </div>
                  ))}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="text-right">Dibawa</TableHead>
                <TableHead className="text-right">Tercatat</TableHead>
                <TableHead className="text-right">Terjual</TableHead>
                <TableHead className="text-right">Kembali</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shown.map(({ item, rows }) => {
                const total = rows.reduce((sum, r) => sum + rowTotal(r, sold), 0);
                const single = rows.length === 1 && rows[0]?.label === "";
                const returnCell = editable ? (
                  <span className="font-medium">{item.out_qty - total}</span>
                ) : (
                  <>
                    <span>{item.return_qty}</span>
                    {!isOpen && item.variance_qty !== 0 ? (
                      <span className="block text-xs text-destructive">
                        Selisih {item.variance_qty}
                      </span>
                    ) : null}
                  </>
                );

                if (single && rows[0]) {
                  const r = rows[0];
                  return (
                    <TableRow key={item.item_id}>
                      <TableCell>
                        <div className="font-medium">{item.item_name}</div>
                        <div className="text-xs text-muted-foreground">
                          {formatRupiah(item.price)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">{item.out_qty}</TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {item.sold_qty}
                      </TableCell>
                      <TableCell className="text-right">
                        {editable && !r.fixed ? (
                          <Input
                            inputMode="numeric"
                            placeholder={String(r.recorded)}
                            aria-label={`Jumlah terjual ${item.item_name}`}
                            className="ml-auto h-9 w-24 text-right text-base sm:text-sm"
                            value={sold[r.key] ?? ""}
                            onChange={(e) => onSold(r.key, e.target.value.replace(/\D/g, ""))}
                          />
                        ) : (
                          <span>{r.recorded}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">{returnCell}</TableCell>
                    </TableRow>
                  );
                }

                return (
                  <React.Fragment key={item.item_id}>
                    <TableRow className="bg-muted/30">
                      <TableCell>
                        <div className="font-medium">{item.item_name}</div>
                        <div className="text-xs text-muted-foreground">
                          {formatRupiah(item.price)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">{item.out_qty}</TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {item.sold_qty}
                      </TableCell>
                      <TableCell className="text-right font-medium">{total}</TableCell>
                      <TableCell className="text-right">{returnCell}</TableCell>
                    </TableRow>
                    {rows.map((r) => (
                      <TableRow key={r.key}>
                        <TableCell className="pl-7 text-muted-foreground">
                          <span>{r.label}</span>
                          {r.extraPrice > 0 ? (
                            <span className="ml-1 text-xs">(+{formatRupiah(r.extraPrice)})</span>
                          ) : null}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">—</TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          {r.recorded}
                        </TableCell>
                        <TableCell className="text-right">
                          {editable && !r.fixed ? (
                            <Input
                              inputMode="numeric"
                              placeholder={String(r.recorded)}
                              aria-label={`Jumlah terjual ${item.item_name} ${r.label}`.trim()}
                              className="ml-auto h-9 w-24 text-right text-base sm:text-sm"
                              value={sold[r.key] ?? ""}
                              onChange={(e) => onSold(r.key, e.target.value.replace(/\D/g, ""))}
                            />
                          ) : (
                            <span>{r.recorded}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">—</TableCell>
                      </TableRow>
                    ))}
                  </React.Fragment>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

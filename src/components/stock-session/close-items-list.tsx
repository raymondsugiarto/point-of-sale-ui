"use client";

import * as React from "react";
import { formatRupiah } from "@/lib/format";
import { sortItems } from "@/lib/item-sort";
import { cn } from "@/lib/utils";
import { useItemView } from "@/hooks/use-item-view";
import { ItemViewToolbar } from "./item-view-toolbar";
import { Input } from "@/components/ui/input";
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
      <ul
        className={cn(
          view.layout === "grid"
            ? "grid grid-cols-1 gap-2 sm:grid-cols-2"
            : "divide-y rounded-md border",
        )}
      >
        {shown.map(({ item, rows }) => {
          const total = rows.reduce((sum, r) => sum + rowTotal(r, sold), 0);
          return (
            <li
              key={item.item_id}
              className={cn("space-y-2 px-3 py-2", view.layout === "grid" && "rounded-md border")}
            >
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
                        <span className="block text-destructive">Selisih {item.variance_qty}</span>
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
                        className="w-24 text-base sm:text-sm"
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
    </div>
  );
}

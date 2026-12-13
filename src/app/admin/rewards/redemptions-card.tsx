"use client";

import * as React from "react";
import { errorMessage } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { rewardApi, type RedemptionOutput } from "@/lib/reward-api";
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

/** The latest redemptions of every customer: who spent how many points on what. */
export function RedemptionsCard() {
  const [items, setItems] = React.useState<RedemptionOutput[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const ctrl = new AbortController();
    rewardApi
      .redemptions({ page_size: 10 }, ctrl.signal)
      .then((out) => {
        setItems(out.items);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) setError(errorMessage(err, "Tidak dapat memuat penukaran."));
      });
    return () => ctrl.abort();
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Penukaran terbaru</CardTitle>
        <CardDescription>Kode penukaran ditunjukkan pelanggan ke driver.</CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : items === null ? (
          <Skeleton className="h-24 w-full" />
        ) : items.length === 0 ? (
          <p className="rounded-md bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
            Belum ada penukaran.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Kode</TableHead>
                <TableHead>Pelanggan</TableHead>
                <TableHead>Reward</TableHead>
                <TableHead className="text-right">Poin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>
                    <div className="font-mono text-xs font-medium">{r.code}</div>
                    <div className="text-xs text-muted-foreground">
                      {r.redeemed_at ? formatDateTime(r.redeemed_at) : ""}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>{r.customer_name}</div>
                    <div className="text-xs text-muted-foreground">{r.customer_phone}</div>
                  </TableCell>
                  <TableCell>
                    {r.reward_name}
                    {r.item_name ? (
                      <div className="text-xs text-muted-foreground">
                        {r.item_qty}× {r.item_name}
                      </div>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    −{r.points_spent.toLocaleString("id-ID")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

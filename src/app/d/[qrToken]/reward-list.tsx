"use client";

import { GiftIcon } from "lucide-react";
import type { CustomerRewardOutput } from "@/lib/customer-api";
import { Button } from "@/components/ui/button";

interface RewardListProps {
  rewards: CustomerRewardOutput[];
  /** The customer's points, to tell what they can redeem. */
  points: number;
  onRedeem: (reward: CustomerRewardOutput) => void;
}

/** Rewards the customer can buy with points, cheapest first; short of points shows how many are missing. */
export function RewardList({ rewards, points, onRedeem }: RewardListProps) {
  return (
    <ul className="space-y-3">
      {rewards.map((r) => {
        const missing = r.points_cost - points;
        return (
          <li key={r.id} className="flex items-center gap-3 rounded-lg border bg-card p-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent">
              <GiftIcon className="size-5 text-primary" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{r.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {r.item_name ? `${r.item_qty}× ${r.item_name}` : r.description}
              </p>
              <p className="text-sm font-semibold text-primary tabular-nums">
                {r.points_cost.toLocaleString("id-ID")} poin
              </p>
            </div>
            {missing > 0 ? (
              <span className="shrink-0 text-right text-xs text-muted-foreground">
                Kurang {missing.toLocaleString("id-ID")} poin
              </span>
            ) : (
              <Button className="min-h-11 shrink-0" onClick={() => onRedeem(r)}>
                Tukar
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

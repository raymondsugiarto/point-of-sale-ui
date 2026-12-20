"use client";

import { LayoutGridIcon, ListIcon } from "lucide-react";
import { ITEM_SORT_LABELS, type ItemLayout, type ItemSortKey } from "@/lib/item-sort";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ItemViewToolbarProps {
  sort: ItemSortKey;
  layout: ItemLayout;
  onSort: (key: ItemSortKey) => void;
  onLayout: (layout: ItemLayout) => void;
  /** Sorting by carried quantity only makes sense once items have one. */
  withQty?: boolean;
}

/** Sort picker and list/grid toggle for the items in a session dialog. */
export function ItemViewToolbar({ sort, layout, onSort, onLayout, withQty }: ItemViewToolbarProps) {
  const keys = (Object.keys(ITEM_SORT_LABELS) as ItemSortKey[]).filter(
    (k) => withQty || k !== "qty-desc",
  );
  return (
    <div className="flex items-center gap-2">
      <Select<string>
        value={sort}
        onValueChange={(v) => onSort((v ?? "default") as ItemSortKey)}
        items={keys.map((k) => ({ value: k, label: ITEM_SORT_LABELS[k] }))}
      >
        <SelectTrigger className="min-w-0 flex-1" aria-label="Urutkan item">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {keys.map((k) => (
            <SelectItem key={k} value={k}>
              {ITEM_SORT_LABELS[k]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant={layout === "list" ? "secondary" : "outline"}
        size="icon"
        aria-label="Tampilan daftar"
        aria-pressed={layout === "list"}
        onClick={() => onLayout("list")}
      >
        <ListIcon aria-hidden />
      </Button>
      <Button
        variant={layout === "grid" ? "secondary" : "outline"}
        size="icon"
        aria-label="Tampilan kotak"
        aria-pressed={layout === "grid"}
        onClick={() => onLayout("grid")}
      >
        <LayoutGridIcon aria-hidden />
      </Button>
    </div>
  );
}

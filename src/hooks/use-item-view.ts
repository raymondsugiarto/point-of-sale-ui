"use client";

import * as React from "react";
import type { ItemLayout, ItemSortKey } from "@/lib/item-sort";

interface ItemView {
  sort: ItemSortKey;
  layout: ItemLayout;
}

const KEY = "brewflow.item-view";
const DEFAULT: ItemView = { sort: "default", layout: "list" };
const listeners = new Set<() => void>();
let cache: ItemView | null = null;

function read(): ItemView {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    cache = raw ? { ...DEFAULT, ...(JSON.parse(raw) as Partial<ItemView>) } : DEFAULT;
  } catch {
    cache = DEFAULT;
  }
  return cache;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** How items are sorted and laid out in the start/close session dialogs; remembered on this device. */
export function useItemView() {
  const view = React.useSyncExternalStore(subscribe, read, () => DEFAULT);
  const update = React.useCallback((patch: Partial<ItemView>) => {
    cache = { ...read(), ...patch };
    try {
      window.localStorage.setItem(KEY, JSON.stringify(cache));
    } catch {
      // storage unavailable: the choice lasts until reload
    }
    listeners.forEach((l) => l());
  }, []);
  return {
    ...view,
    setSort: (sort: ItemSortKey) => update({ sort }),
    setLayout: (layout: ItemLayout) => update({ layout }),
  };
}

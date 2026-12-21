"use client";

import { useSyncExternalStore } from "react";

export type WishlistItem = {
  id: string;
  slug: string;
  title: string;
  price: number /* tetri */;
  image: string | null;
  shopName: string;
};

// shortcut: wishlist lives in localStorage per device; move to the user record when accounts sync is needed.
const KEY = "pirveli:wishlist";
const EMPTY: WishlistItem[] = [];
const listeners = new Set<() => void>();
let cacheRaw: string | null = null;
let cache: WishlistItem[] = EMPTY;

function read(): WishlistItem[] {
  const raw = window.localStorage.getItem(KEY);
  if (raw === cacheRaw) return cache;
  cacheRaw = raw;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cache = Array.isArray(parsed) ? (parsed as WishlistItem[]) : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(items: WishlistItem[]) {
  window.localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const noopSubscribe = () => () => {};

export function useWishlist() {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  return {
    items,
    ready,
    has: (id: string) => items.some((i) => i.id === id),
    toggle: (item: WishlistItem): boolean => {
      const current = read();
      const saved = current.some((i) => i.id === item.id);
      write(saved ? current.filter((i) => i.id !== item.id) : [item, ...current]);
      return !saved;
    },
    remove: (id: string) => write(read().filter((i) => i.id !== id)),
  };
}

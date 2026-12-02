"use client";

import { useCallback, useSyncExternalStore } from "react";

const emptyList: readonly string[] = [];
const snapshotCache = new Map<
  string,
  { raw: string | null; list: readonly string[] }
>();

function readList(key: string): readonly string[] {
  try {
    const raw = localStorage.getItem(key);
    const cached = snapshotCache.get(key);
    if (cached && cached.raw === raw) return cached.list;
    if (!raw) {
      snapshotCache.set(key, { raw, list: emptyList });
      return emptyList;
    }
    const parsed = JSON.parse(raw) as unknown;
    const list = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : emptyList;
    snapshotCache.set(key, { raw, list });
    return list;
  } catch {
    return emptyList;
  }
}

export function writeStoredIds(key: string, ids: Iterable<string>) {
  try {
    const list = Array.from(new Set(ids));
    const raw = JSON.stringify(list);
    localStorage.setItem(key, raw);
    snapshotCache.set(key, { raw, list });
    window.dispatchEvent(new Event("khupho-store:" + key));
  } catch {
    // Ignore storage errors when private browsing disables localStorage.
  }
}

export function useStoredIds(key: string): readonly string[] {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const eventName = "khupho-store:" + key;
      const onStorage = (event: StorageEvent) => {
        if (event.key === null || event.key === key) onStoreChange();
      };
      window.addEventListener(eventName, onStoreChange);
      window.addEventListener("storage", onStorage);
      return () => {
        window.removeEventListener(eventName, onStoreChange);
        window.removeEventListener("storage", onStorage);
      };
    },
    [key],
  );

  const getSnapshot = useCallback(() => readList(key), [key]);
  const getServerSnapshot = useCallback(() => emptyList, []);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

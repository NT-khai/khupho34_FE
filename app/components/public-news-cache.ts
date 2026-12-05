"use client";

import { useEffect, useEffectEvent } from "react";
import { PAGE_TIMEOUT_MS } from "../../request-policy.mjs";
import type { CategoryNews, LatestPostsPage } from "../news-api";
import {
  PUBLIC_CONTENT_TTL,
  type PublicContentSnapshot,
} from "../public-content-cache";

type NewsPage = LatestPostsPage | CategoryNews;

const ttl = PUBLIC_CONTENT_TTL * 1000;
const prefix = "khupho:public-news:v1:";
const maxEntries = 16;
const memory = new Map<string, PublicContentSnapshot<NewsPage>>();
const inFlight = new Map<string, Promise<PublicContentSnapshot<NewsPage>>>();

export function newsFeedUrl(page: number, category?: string) {
  const params = new URLSearchParams({ page: String(page) });
  if (category) params.set("category", category);
  return `/api/public/news-feed?${params}`;
}

function isNewsSnapshot(
  value: unknown,
): value is PublicContentSnapshot<NewsPage> {
  if (
    !value ||
    typeof value !== "object" ||
    !("fetchedAt" in value) ||
    !("data" in value)
  ) {
    return false;
  }

  const { data, fetchedAt } = value;
  return (
    typeof fetchedAt === "number" &&
    Number.isFinite(fetchedAt) &&
    fetchedAt > 0 &&
    !!data &&
    typeof data === "object" &&
    "posts" in data &&
    Array.isArray(data.posts)
  );
}

function readStored(key: string): PublicContentSnapshot<NewsPage> | undefined {
  try {
    const snapshot: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return isNewsSnapshot(snapshot) ? snapshot : undefined;
  } catch {
    return undefined;
  }
}

function readPage(url: string) {
  const saved = readStored(prefix + url);
  const current = memory.get(url);
  if (saved && (!current || saved.fetchedAt >= current.fetchedAt)) return saved;
  return current;
}

function savePage(url: string, snapshot: PublicContentSnapshot<NewsPage>) {
  memory.delete(url);
  memory.set(url, snapshot);
  const oldest = memory.keys().next();
  if (memory.size > maxEntries && !oldest.done) memory.delete(oldest.value);

  try {
    const serialized = JSON.stringify(snapshot);
    if (serialized.length > 100_000) return;

    const entries = Object.keys(localStorage)
      .filter((key) => key.startsWith(prefix) && key !== prefix + url)
      .map((key) => ({ key, fetchedAt: readStored(key)?.fetchedAt ?? 0 }))
      .sort((first, second) => second.fetchedAt - first.fetchedAt);

    for (const { key } of entries.slice(maxEntries - 1))
      localStorage.removeItem(key);
    localStorage.setItem(prefix + url, serialized);
  } catch {
    // The in-memory cache also works when browser storage is unavailable or full.
  }
}

export function loadPublicNewsPage<T extends NewsPage>(url: string) {
  const cached = readPage(url);
  if (cached && Date.now() - cached.fetchedAt < ttl) {
    return Promise.resolve(cached.data as T);
  }

  let pending = inFlight.get(url);
  if (!pending) {
    pending = fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    })
      .then(async (response) => {
        if (response.status === 404) {
          memory.delete(url);
          try {
            localStorage.removeItem(prefix + url);
          } catch {
            // Storage can be disabled.
          }
        }
        if (!response.ok) throw new Error("Could not load news");
        const snapshot: unknown = await response.json();
        if (!isNewsSnapshot(snapshot)) throw new Error("Invalid news response");
        const serverTime = Date.parse(response.headers.get("date") ?? "");
        const fetchedAt = Number.isFinite(serverTime)
          ? Date.now() - Math.max(0, serverTime - snapshot.fetchedAt)
          : Math.min(Date.now(), snapshot.fetchedAt);
        const adjusted = { ...snapshot, fetchedAt };
        savePage(url, adjusted);
        return adjusted;
      })
      .finally(() => inFlight.delete(url));
    inFlight.set(url, pending);
  }
  return pending.then(({ data }) => data as T);
}

export function usePublicNewsRefresh<T extends NewsPage>(
  url: string | null,
  initial: PublicContentSnapshot<T> | null | undefined,
  onData: (data: T) => void,
) {
  const showData = useEffectEvent(onData);

  useEffect(() => {
    if (!url) return;
    let active = true;
    let running = false;
    let timer: ReturnType<typeof setTimeout>;
    let shownAt = 0;

    async function refresh(pageUrl: string) {
      if (document.hidden || running) return;
      running = true;
      clearTimeout(timer);
      let delay = ttl;
      try {
        let current = readPage(pageUrl);
        if (
          initial &&
          isNewsSnapshot(initial) &&
          (!current || initial.fetchedAt > current.fetchedAt)
        ) {
          current = initial;
          savePage(pageUrl, initial);
        }
        if (current && current.fetchedAt > shownAt) {
          shownAt = current.fetchedAt;
          showData(current.data as T);
        }
        if (current && Date.now() - current.fetchedAt < ttl) {
          delay = Math.max(1, current.fetchedAt + ttl - Date.now());
          return;
        }
        const data = await loadPublicNewsPage<T>(pageUrl);
        if (active) {
          shownAt = readPage(pageUrl)?.fetchedAt ?? Date.now();
          showData(data);
          delay = Math.max(30_000, shownAt + ttl - Date.now());
        }
      } catch {
        // Leave the last successfully displayed page visible.
      } finally {
        running = false;
        if (active && !document.hidden) timer = setTimeout(check, delay);
      }
    }

    const check = () => void refresh(url);
    const onVisibility = () => {
      if (document.hidden) clearTimeout(timer);
      else check();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === prefix + url) check();
    };

    queueMicrotask(() => {
      if (active) check();
    });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("storage", onStorage);
    };
  }, [url, initial]);
}

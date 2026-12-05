"use client";

import { useEffect, useRef, useState } from "react";
import {
  adminListCacheRevision,
  isCacheableAdminList,
  readAdminList,
  storeAdminList,
} from "./admin-list-cache";
import { readAdminJson } from "./admin-request";

export type AdminPage<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export function useAdminList<T>(
  path: string,
  revision: number,
  errorMessage: string,
) {
  const [result, setResult] = useState<{
    path: string;
    revision: number;
    data?: T;
    error?: string;
  }>();
  const previous = useRef<{ path: string; revision: number } | undefined>(undefined);

  useEffect(() => {
    const controller = new AbortController();
    const forceReload = previous.current?.path === path && previous.current.revision !== revision;
    previous.current = { path, revision };
    const cacheable = isCacheableAdminList(path);
    const cacheRevision = adminListCacheRevision();

    async function load() {
      const cached = cacheable && !forceReload ? readAdminList<T>(path) : undefined;
      if (cached !== undefined) return cached;

      const data = await readAdminJson<T>(path, controller.signal);
      if (cacheable && !controller.signal.aborted) storeAdminList(path, data, cacheRevision);
      return data;
    }

    load()
      .then((data) => {
        if (!controller.signal.aborted) setResult({ path, revision, data });
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setResult({
            path,
            revision,
            error: failure instanceof Error ? failure.message : errorMessage,
          });
        }
      });
    return () => controller.abort();
  }, [path, revision, errorMessage]);

  const current = result?.path === path ? result : undefined;
  const loading = current?.revision !== revision;
  return {
    data: current?.data,
    error: loading ? undefined : current?.error,
    loading,
  };
}

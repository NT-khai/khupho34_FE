"use client";

import { useEffect, useState } from "react";
import { adminRequest } from "./admin-request";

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

  useEffect(() => {
    const controller = new AbortController();
    adminRequest(path, { signal: controller.signal })
      .then((response) => response.json() as Promise<T>)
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

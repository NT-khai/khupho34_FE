import { PAGE_TIMEOUT_MS } from "../request-policy.mjs";

export const jsonHeaders = { "Content-Type": "application/json" };

export type Session = { id: string; role: string; full_name: string };

let refreshInFlight: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch("/auth/refresh", {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      signal: AbortSignal.timeout(PAGE_TIMEOUT_MS),
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

async function waitForRefresh(signal?: AbortSignal) {
  if (!signal) return refreshSession();
  signal.throwIfAborted();

  let onAbort: () => void = () => {};
  const cancelled = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason);
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    return await Promise.race([refreshSession(), cancelled]);
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}

export async function withSession(url: string, options: RequestInit = {}) {
  const request: RequestInit = {
    ...options,
    cache: "no-store",
    credentials: "same-origin",
  };
  const response = await fetch(url, request);
  if (response.status !== 401 || options.signal?.aborted) return response;
  const refreshed = await waitForRefresh(options.signal ?? undefined);
  return refreshed && !options.signal?.aborted ? fetch(url, request) : response;
}

export function adminLoginHref(path: string, denied = false) {
  return (
    "/login?next=" + encodeURIComponent(path) + (denied ? "&access=denied" : "")
  );
}

export function safeAdminPath(path: string | null) {
  return path && /^\/admin(?:\/[a-z0-9-]+)*$/i.test(path) ? path : "/admin";
}

export async function logout() {
  return fetch("/auth/logout", {
    method: "POST",
    headers: jsonHeaders,
    credentials: "same-origin",
    body: "{}",
  });
}

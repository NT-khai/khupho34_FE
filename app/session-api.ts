export const jsonHeaders = { "Content-Type": "application/json" };

export type Session = { id: string; role: string; full_name: string };

let refreshInFlight: Promise<boolean> | null = null;

export async function refreshSession(signal?: AbortSignal): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch("/auth/refresh", {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      signal,
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

export async function withSession(url: string, options: RequestInit = {}) {
  const request: RequestInit = {
    ...options,
    cache: "no-store",
    credentials: "same-origin",
  };
  const response = await fetch(url, request);
  if (response.status !== 401) return response;
  const refreshed = await refreshSession(options.signal ?? undefined);
  return refreshed ? fetch(url, request) : response;
}

export function adminLoginHref(path: string, denied = false) {
  return "/login?next=" + encodeURIComponent(path) + (denied ? "&access=denied" : "");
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

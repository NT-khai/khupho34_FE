export const jsonHeaders = { "Content-Type": "application/json" };

export type Session = { id: string; role: string; full_name: string };

export async function withSession(url: string, options: RequestInit = {}) {
  const request = { ...options, cache: "no-store" } as const;
  const response = await fetch(url, request);
  if (response.status !== 401) return response;
  const refresh = await fetch("/auth/refresh", {
    method: "POST",
    cache: "no-store",
    signal: options.signal,
  });
  return refresh.ok ? fetch(url, request) : response;
}

export function adminLoginHref(path: string, denied = false) {
  return "/login?next=" + encodeURIComponent(path) + (denied ? "&access=denied" : "");
}

export function safeAdminPath(path: string | null) {
  return path && /^\/admin(?:\/[a-z0-9-]+)*$/i.test(path) ? path : "/admin";
}

export async function logout() {
  return fetch("/auth/logout", { method: "POST", headers: jsonHeaders, body: "{}" });
}

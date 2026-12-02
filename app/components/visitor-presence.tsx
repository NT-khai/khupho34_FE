"use client";

import { useEffect } from "react";

const sessionKey = "khupho-visitor-id";

function getVisitorId(): string {
  try {
    const existing = sessionStorage.getItem(sessionKey);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const created =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(sessionKey, created);
    return created;
  } catch {
    return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export default function VisitorPresence() {
  useEffect(() => {
    const visitorId = getVisitorId();
    const payload = JSON.stringify({ visitorId });

    function ping() {
      void fetch("/api/public/news/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => undefined);
    }

    function leave() {
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.sendBeacon === "function"
      ) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/public/news/presence/leave", blob);
      }
    }

    ping();
    const timer = setInterval(ping, 25_000);
    window.addEventListener("pagehide", leave);

    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", leave);
    };
  }, []);

  return null;
}

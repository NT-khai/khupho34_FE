"use client";

import { useSyncExternalStore } from "react";
import Icon from "./ui-icon";

export type ToastVariant = "success" | "error" | "info";

export type ToastItem = {
  id: number;
  message: string;
  variant: ToastVariant;
};

let nextId = 1;
let items: ToastItem[] = [];
const emptyList: ToastItem[] = [];
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function dismissToast(id: number) {
  const next = items.filter((item) => item.id !== id);
  if (next.length === items.length) return;
  items = next;
  emit();
}

export function showToast(
  message: string,
  variant: ToastVariant = "success",
  durationMs?: number,
) {
  if (typeof window === "undefined") return;
  const id = nextId++;
  items = [...items.slice(-4), { id, message, variant }];
  emit();
  const timeout = durationMs ?? (variant === "error" ? 5500 : 4000);
  if (timeout > 0) {
    window.setTimeout(() => dismissToast(id), timeout);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return items;
}

function getServerSnapshot() {
  return emptyList;
}

export default function ToastViewport() {
  const toasts = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  if (toasts.length === 0) return null;

  return (
    <div
      className="toast-viewport"
      role="region"
      aria-label="Thông báo hệ thống"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="toast-card"
          data-variant={toast.variant}
          role={toast.variant === "error" ? "alert" : "status"}
        >
          <span className="toast-icon" aria-hidden="true">
            <Icon
              name={
                toast.variant === "error"
                  ? "alert"
                  : toast.variant === "info"
                    ? "bell"
                    : "check"
              }
            />
          </span>
          <p className="toast-message">{toast.message}</p>
          <button
            type="button"
            className="toast-close"
            aria-label="Đóng thông báo"
            onClick={() => dismissToast(toast.id)}
          >
            <Icon name="close" />
          </button>
        </div>
      ))}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "@/app/components/ui-icon";
import { showToast } from "@/app/components/toast";
import { withSession } from "@/app/session-api";
import styles from "./admin.module.css";

type Notice = { id: string; title: string; createdAt: string };
type Snapshot = { unread: number; items: Notice[] };

const dates = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

function readCursor(key: string) {
  try {
    const value = localStorage.getItem(key);
    if (
      value &&
      /^\d{1,20}$/.test(value) &&
      BigInt(value) <= BigInt("18446744073709551615")
    )
      return BigInt(value).toString();
  } catch {
    // The bell continues to work when browser storage is unavailable.
  }
  return "0";
}

export default function AdminNotifications({
  accountId,
}: {
  accountId: string;
}) {
  const [open, setOpen] = useState(false);
  const [connected, setConnected] = useState(false);
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [readThrough, setReadThrough] = useState("0");
  const cursor = useRef("0");
  const reload = useRef<() => void>(() => undefined);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const storageKey = "khupho-feedback-notifications:" + accountId;

  useEffect(() => {
    let stopped = false;
    let socket: WebSocket | undefined;
    let request: AbortController | undefined;
    let retry: ReturnType<typeof setTimeout>;
    let delay = 2000;
    const lifecycle = new AbortController();
    cursor.current = readCursor(storageKey);

    function pull() {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      const after = cursor.current;
      void withSession("/api/admin/feedbacks/notifications?after=" + after, {
        signal: controller.signal,
      })
        .then(async (response) => {
          if (!response.ok) return;
          const data = (await response.json()) as Snapshot;
          if (!stopped && !controller.signal.aborted) {
            setReadThrough(after);
            setSnapshot(data);
          }
        })
        .catch(() => undefined);
    }
    reload.current = pull;

    async function reconnect() {
      try {
        const session = await withSession("/auth/me", {
          signal: lifecycle.signal,
        });
        if (session.status === 401 || session.status === 403) return;
      } catch {
        // Try again after network connectivity is restored.
      }
      if (!stopped) connect();
    }

    function connect() {
      const url = new URL("/api/admin/notifications", window.location.href);
      url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
      socket = new WebSocket(url);
      socket.onopen = () => {
        if (stopped) return;
        delay = 2000;
        setConnected(true);
        pull();
      };
      socket.onmessage = (event) => {
        if (stopped || event.data !== '{"type":"feedback.created"}') return;
        pull();
        showToast("Có phản ánh mới vừa được gửi.", "info");
        window.dispatchEvent(new Event("feedback-created"));
      };
      socket.onclose = () => {
        if (stopped) return;
        setConnected(false);
        pull();
        retry = setTimeout(() => void reconnect(), delay);
        delay = Math.min(delay * 2, 30_000);
      };
    }

    pull();
    connect();
    return () => {
      stopped = true;
      lifecycle.abort();
      request?.abort();
      clearTimeout(retry);
      socket?.close();
      reload.current = () => undefined;
    };
  }, [storageKey]);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function markRead(id: string) {
    if (BigInt(id) <= BigInt(cursor.current)) return;
    cursor.current = id;
    try {
      localStorage.setItem(storageKey, id);
    } catch {
      /* Keep the value for this page. */
    }
    setReadThrough(id);
    reload.current();
  }

  const unread = snapshot?.unread ?? 0;
  return (
    <div
      className={styles.notifications}
      ref={root}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
    >
      <button
        ref={button}
        type="button"
        className={styles.bell}
        aria-label={unread ? "Thông báo: " + unread + " chưa đọc" : "Thông báo"}
        aria-expanded={open}
        aria-controls="admin-notifications-panel"
        onClick={() => setOpen(!open)}
      >
        <Icon name="bell" />
        {unread > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <section
          id="admin-notifications-panel"
          className={styles.notificationPanel}
          aria-label="Thông báo phản ánh"
        >
          <header className={styles.notificationHeader}>
            <div>
              <h2>Thông báo</h2>
              <p>
                {connected ? "Đang kết nối trực tiếp" : "Đang kết nối lại…"}
              </p>
            </div>
            {!!unread && snapshot?.items[0] && (
              <button
                type="button"
                onClick={() => markRead(snapshot.items[0].id)}
              >
                Đánh dấu đã đọc
              </button>
            )}
          </header>
          {snapshot?.items.length ? (
            <ul className={styles.noticeList}>
              {snapshot.items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={"/admin/feedbacks?feedback=" + item.id}
                    data-unread={BigInt(item.id) > BigInt(readThrough)}
                    onNavigate={() => {
                      markRead(item.id);
                      setOpen(false);
                    }}
                  >
                    <span>{item.title}</span>
                    <time dateTime={item.createdAt}>
                      {dates.format(new Date(item.createdAt))}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.noticeEmpty}>
              {snapshot ? "Chưa có phản ánh." : "Đang tải thông báo…"}
            </p>
          )}
          <Link
            className={styles.noticeFooter}
            href="/admin/feedbacks"
            onNavigate={() => setOpen(false)}
          >
            Xem tất cả phản ánh
          </Link>
        </section>
      )}
    </div>
  );
}

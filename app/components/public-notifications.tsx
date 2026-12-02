"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { newsImageSrc, newsPostHref, type LatestPost } from "../news-api";
import Icon from "./ui-icon";
import { useStoredIds, writeStoredIds } from "./use-stored-ids";

const storageKey = "khupho-seen-posts";

const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

function excerpt(content: string, maxLength = 110): string {
  const clean = content.trim().replace(/\s+/g, " ");
  if (clean.length <= maxLength) return clean;
  return clean.slice(0, maxLength).trimEnd() + "…";
}

export default function PublicNotifications({
  initialPosts,
  onNavigate,
}: {
  initialPosts: LatestPost[] | null | undefined;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [fetchedPosts, setFetchedPosts] = useState<LatestPost[] | null>(null);
  const seenList = useStoredIds(storageKey);
  const seenIds = new Set(seenList);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const posts = fetchedPosts ?? initialPosts ?? [];

  useEffect(() => {
    let active = true;
    fetch("/api/public/news/posts?page=1", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { posts?: LatestPost[] } | LatestPost[] | null) => {
        if (!active || !data) return;
        const list = Array.isArray(data) ? data : data.posts;
        if (Array.isArray(list)) setFetchedPosts(list);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  function markSeen(ids: string[]) {
    const next = new Set(seenIds);
    for (const id of ids) next.add(id);
    writeStoredIds(storageKey, Array.from(next).slice(-50));
  }

  const unreadCount = posts.filter((post) => !seenIds.has(post.id)).length;

  return (
    <div
      className="public-notifications"
      ref={rootRef}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="notification-link"
        aria-label={
          unreadCount > 0
            ? `Thông báo: ${unreadCount} bài viết mới`
            : "Thông báo bài viết mới"
        }
        aria-expanded={open}
        aria-controls="public-notifications-panel"
        onClick={() => setOpen((current) => !current)}
      >
        <Icon name="bell" />
        {unreadCount > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <section
          id="public-notifications-panel"
          className="notification-popover"
          aria-label="Thông báo bài đăng mới"
        >
          <header className="notification-popover-header">
            <div>
              <h2>Bài đăng mới</h2>
              <p>
                {posts.length
                  ? `${posts.length} bài viết gần đây`
                  : "Chưa có bài viết mới"}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notification-mark-read"
                onClick={() => markSeen(posts.map((post) => post.id))}
              >
                Đánh dấu đã đọc
              </button>
            )}
          </header>
          {posts.length > 0 ? (
            <ul className="notification-popover-list">
              {posts.map((post) => {
                const thumb = newsImageSrc(post.thumbnailUrl);
                const isUnread = !seenIds.has(post.id);
                return (
                  <li key={post.id}>
                    <Link
                      href={newsPostHref(post.category.slug, post.id)}
                      className="notification-popover-item"
                      data-unread={isUnread}
                      onClick={() => {
                        markSeen([post.id]);
                        setOpen(false);
                        onNavigate?.();
                      }}
                    >
                      {thumb && (
                        <Image
                          src={thumb}
                          alt=""
                          width={52}
                          height={52}
                          className="notification-popover-thumb"
                          unoptimized={thumb !== "/logo.webp"}
                        />
                      )}
                      <div className="notification-popover-body">
                        <strong>{post.title}</strong>
                        <p>{excerpt(post.content)}</p>
                        <small>
                          {post.category.name} ·{" "}
                          <time dateTime={post.createdAt || post.publishedAt}>
                            {dateFormat.format(
                              new Date(post.createdAt || post.publishedAt),
                            )}
                          </time>
                        </small>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="notification-popover-empty">
              Hiện chưa có bài viết mới nào.
            </p>
          )}
          <Link
            href="/#thong-bao"
            className="notification-popover-footer"
            onClick={() => {
              setOpen(false);
              onNavigate?.();
            }}
          >
            Xem tất cả bài đăng mới nhất
          </Link>
        </section>
      )}
    </div>
  );
}

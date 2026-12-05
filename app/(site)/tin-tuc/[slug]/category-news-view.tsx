"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { loadPublicNewsPage, newsFeedUrl, usePublicNewsRefresh } from "@/app/components/public-news-cache";
import Icon from "@/app/components/ui-icon";
import {
  newsImageSrc,
  newsPostHref,
  normalizeCategoryNews,
  type CategoryNews,
} from "@/app/news-api";
import type { PublicContentSnapshot } from "@/app/public-content-cache";

const dateTimeFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

export default function CategoryNewsView({
  slug,
  initial,
}: {
  slug: string;
  initial: PublicContentSnapshot<CategoryNews>;
}) {
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [data, setData] = useState(initial.data);
  const [status, setStatus] = useState<
    "idle" | "waiting" | "searching" | "error"
  >("idle");
  const hasSearched = useRef(false);
  const pageAbort = useRef<AbortController | null>(null);
  const { posts, page, total, totalPages } = data;
  const categoryUrl = `/api/public/news/categories/${encodeURIComponent(slug)}`;

  usePublicNewsRefresh(
    !query.trim() && !activeQuery && status === "idle" ? newsFeedUrl(page, slug) : null,
    page === 1 ? initial : undefined,
    setData,
  );

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed && !hasSearched.current) return;

    const controller = new AbortController();
    const timer = setTimeout(() => {
      hasSearched.current = true;
      pageAbort.current?.abort();
      setStatus("searching");
      const params = new URLSearchParams();
      if (trimmed) params.set("q", trimmed);
      params.set("page", "1");

      const url = `${categoryUrl}?${params.toString()}`;
      const request = trimmed
        ? fetchSearchResults(url, controller.signal)
        : loadPublicNewsPage<CategoryNews>(newsFeedUrl(1, slug));
      request
        .then((raw) => {
          if (controller.signal.aborted) return;
          const data = normalizeCategoryNews(raw, 1);
          setActiveQuery(trimmed);
          setData(data);
          setStatus("idle");
        })
        .catch(() => {
          if (!controller.signal.aborted) setStatus("error");
        });
    }, 2000);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, categoryUrl, slug]);

  useEffect(() => () => pageAbort.current?.abort(), []);

  function handleQueryChange(value: string) {
    setQuery(value);
    const trimmed = value.trim();
    if (!trimmed && !hasSearched.current) {
      setStatus("idle");
    } else {
      setStatus("waiting");
    }
  }

  function clearSearch() {
    pageAbort.current?.abort();
    setQuery("");
    setActiveQuery("");
    hasSearched.current = false;
    setData(initial.data);
    setStatus("idle");
  }

  function goToPage(nextPage: number) {
    if (nextPage < 1 || nextPage > totalPages || nextPage === page) return;
    pageAbort.current?.abort();
    const controller = new AbortController();
    pageAbort.current = controller;
    setStatus("searching");

    const params = new URLSearchParams();
    if (activeQuery) params.set("q", activeQuery);
    params.set("page", String(nextPage));

    const url = `${categoryUrl}?${params.toString()}`;
    const request = activeQuery
      ? fetchSearchResults(url, controller.signal)
      : loadPublicNewsPage<CategoryNews>(newsFeedUrl(nextPage, slug));
    request
      .then((raw) => {
        if (controller.signal.aborted) return;
        const data = normalizeCategoryNews(raw, nextPage);
        setData(data);
        setStatus("idle");
        document
          .getElementById("latest-news")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
  }

  return (
    <div className="category-news-container">
      <form
        className="news-search-form"
        role="search"
        onSubmit={(event) => event.preventDefault()}
      >
        <label className="news-search-box">
          <span className="news-search-icon" aria-hidden="true">
            <Icon name="search" />
          </span>
          <input
            type="search"
            value={query}
            onChange={(event) => handleQueryChange(event.target.value)}
            placeholder="Tìm kiếm theo tiêu đề bài viết"
            aria-label="Tìm kiếm theo tiêu đề bài viết"
            maxLength={120}
          />
          {query && (
            <button
              type="button"
              className="news-search-clear"
              aria-label="Xóa từ khóa tìm kiếm"
              onClick={clearSearch}
            >
              <Icon name="close" />
            </button>
          )}
        </label>
        {status === "waiting" && (
          <p className="news-search-status" role="status">
            Đang chờ nhập xong để tìm kiếm…
          </p>
        )}
        {status === "searching" && (
          <p className="news-search-status" role="status">
            Đang tải kết quả…
          </p>
        )}
        {status === "error" && (
          <p className="news-search-status news-search-error" role="alert">
            Chưa tìm kiếm được lúc này. Vui lòng thử lại.
          </p>
        )}
      </form>

      {posts.length === 0 ? (
        <p className="panel notice-panel">
          {activeQuery || query.trim()
            ? "Không tìm thấy bài viết nào có tiêu đề phù hợp."
            : "Chưa có bài viết được đăng."}
        </p>
      ) : (
        <>
          <ul className="news-overview-grid">
            {posts.map((post) => {
              const thumb = newsImageSrc(post.thumbnailUrl) ?? "/logo.webp";
              const published = post.publishedAt || post.createdAt;
              return (
                <li key={post.id}>
                  <Link
                    href={newsPostHref(slug, post.id)}
                    className="panel news-overview-card"
                  >
                    <div className="news-overview-thumb">
                      <Image
                        src={thumb}
                        alt={post.title}
                        width={480}
                        height={300}
                        unoptimized={thumb !== "/logo.webp"}
                      />
                    </div>
                    <div className="news-overview-body">
                      <h3 className="news-overview-title">{post.title}</h3>
                      <p className="news-overview-date">
                        <Icon name="clock" />
                        <span>
                          Phát hành:{" "}
                          <time dateTime={published}>
                            {dateTimeFormat.format(new Date(published))}
                          </time>
                        </span>
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {totalPages > 1 && (
            <nav className="news-pagination" aria-label="Phân trang bài viết">
              <button
                type="button"
                className="pagination-btn"
                disabled={page <= 1 || status === "searching"}
                onClick={() => goToPage(page - 1)}
              >
                <Icon name="chevronLeft" />
                <span>Trước</span>
              </button>

              <div className="pagination-pages">
                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1,
                ).map((pageNumber) => (
                  <button
                    key={pageNumber}
                    type="button"
                    className="pagination-page-btn"
                    data-active={pageNumber === page}
                    aria-current={pageNumber === page ? "page" : undefined}
                    disabled={status === "searching"}
                    onClick={() => goToPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="pagination-btn"
                disabled={page >= totalPages || status === "searching"}
                onClick={() => goToPage(page + 1)}
              >
                <span>Sau</span>
                <Icon name="chevronRight" />
              </button>

              <span className="pagination-summary">
                Trang {page}/{totalPages} · {total} bài viết
              </span>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

async function fetchSearchResults(url: string, signal: AbortSignal): Promise<CategoryNews> {
  const response = await fetch(url, { cache: "no-store", signal });
  if (!response.ok) throw new Error("Search failed");
  return response.json() as Promise<CategoryNews>;
}

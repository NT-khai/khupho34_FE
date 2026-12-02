"use client";

import { useEffect, useRef, useState } from "react";
import {
  normalizeLatestPostsPage,
  type LatestPost,
  type LatestPostsPage,
} from "../news-api";
import NewsList from "./news-list";
import Icon from "./ui-icon";

export default function LatestNewsView({
  initialData,
}: {
  initialData: LatestPostsPage;
}) {
  const [data, setData] = useState<LatestPostsPage>(initialData);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  function goToPage(nextPage: number) {
    if (nextPage < 1 || nextPage > data.totalPages || nextPage === data.page)
      return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);

    fetch(`/api/public/news/posts?page=${nextPage}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed");
        return res.json() as Promise<LatestPostsPage | LatestPost[]>;
      })
      .then((nextRaw) => {
        setData(normalizeLatestPostsPage(nextRaw, nextPage));
        setLoading(false);
        document
          .getElementById("thong-bao")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        setLoading(false);
      });
  }

  return (
    <div className="latest-news-wrapper">
      <NewsList
        posts={data.posts.map((post) => ({
          ...post,
          categorySlug: post.category.slug,
          categoryName: post.category.name,
        }))}
      />

      {data.totalPages > 1 && (
        <nav
          className="news-pagination"
          aria-label="Phân trang bài đăng mới nhất"
        >
          <button
            type="button"
            className="pagination-btn"
            disabled={data.page <= 1 || loading}
            onClick={() => goToPage(data.page - 1)}
          >
            <Icon name="chevronLeft" />
            <span>Trước</span>
          </button>

          <div className="pagination-pages">
            {Array.from({ length: data.totalPages }, (_, i) => i + 1).map(
              (pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  className="pagination-page-btn"
                  data-active={pageNumber === data.page}
                  aria-current={pageNumber === data.page ? "page" : undefined}
                  disabled={loading}
                  onClick={() => goToPage(pageNumber)}
                >
                  {pageNumber}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            className="pagination-btn"
            disabled={data.page >= data.totalPages || loading}
            onClick={() => goToPage(data.page + 1)}
          >
            <span>Sau</span>
            <Icon name="chevronRight" />
          </button>

          <span className="pagination-summary">
            Trang {data.page}/{data.totalPages} · {data.total} bài viết
          </span>
        </nav>
      )}
    </div>
  );
}

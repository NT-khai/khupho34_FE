"use client";

import { useEffect, useRef, useState } from "react";
import type { LatestPostsPage } from "../news-api";
import type { PublicContentSnapshot } from "../public-content-cache";
import NewsList, { NewsMessage } from "./news-list";
import { newsFeedUrl, loadPublicNewsPage, usePublicNewsRefresh } from "./public-news-cache";
import Icon from "./ui-icon";

export default function LatestNewsView({
  initial,
}: {
  initial: PublicContentSnapshot<LatestPostsPage> | null | undefined;
}) {
  const [data, setData] = useState(initial?.data);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const page = data?.page ?? 1;

  usePublicNewsRefresh(
    loading ? null : newsFeedUrl(page),
    page === 1 ? initial : undefined,
    setData,
  );
  useEffect(() => () => abortRef.current?.abort(), []);

  function goToPage(nextPage: number) {
    if (!data || nextPage < 1 || nextPage > data.totalPages || nextPage === data.page)
      return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);

    loadPublicNewsPage<LatestPostsPage>(newsFeedUrl(nextPage))
      .then((nextData) => {
        if (controller.signal.aborted) return;
        setData(nextData);
        setLoading(false);
        document
          .getElementById("thong-bao")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
  }

  if (!data) return <NewsMessage>Chưa tải được bài đăng mới nhất.</NewsMessage>;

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

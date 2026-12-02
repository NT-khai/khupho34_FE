"use client";

import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import forms from "@/app/components/forms.module.css";
import { showToast } from "@/app/components/toast";
import Icon from "@/app/components/ui-icon";
import { jsonHeaders } from "@/app/session-api";
import { adminRequest } from "./admin-request";
import AdminPagination from "./admin-pagination";
import styles from "./admin.module.css";
import { useAdminList, type AdminPage } from "./use-admin-list";

type FeedbackStatus = "PENDING" | "PROCESSING" | "RESOLVED";

type FeedbackRow = {
  id: string;
  title: string;
  content: string;
  imageUrl: string | null;
  imageUrls: string[];
  senderName: string;
  senderPhone: string;
  location: string;
  status: FeedbackStatus;
  createdAt: string;
  updatedAt: string;
};

type FeedbackPage = AdminPage<FeedbackRow> & {
  counts: {
    all: number;
    pending: number;
    processing: number;
    resolved: number;
  };
};

const statusOptions: readonly { value: FeedbackStatus; label: string }[] = [
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "PROCESSING", label: "Đang xử lý" },
  { value: "RESOLVED", label: "Đã giải quyết" },
];

const dateTimeFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

export default function FeedbacksManager() {
  const highlightedId = useSearchParams().get("feedback");
  return <FeedbackList key={highlightedId} highlightedId={highlightedId} />;
}

function FeedbackList({ highlightedId }: { highlightedId: string | null }) {
  const [page, setPage] = useState<number>();
  const [filter, setFilter] = useState<"ALL" | FeedbackStatus>("ALL");
  const [query, setQuery] = useState("");
  const [savingIds, setSavingIds] = useState<Set<string>>(() => new Set());
  const [confirmDelete, setConfirmDelete] = useState<FeedbackRow>();
  const [deleting, setDeleting] = useState(false);
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  const params = new URLSearchParams({ page: String(page ?? 1) });
  if (page === undefined && highlightedId) params.set("focus", highlightedId);
  if (filter !== "ALL") params.set("status", filter);
  const searchTerm = query.trim();
  if (searchTerm) params.set("q", searchTerm);
  const { data, error, loading } = useAdminList<FeedbackPage>(
    `feedbacks?${params}`,
    revision,
    "Không tải được danh sách phản ánh.",
  );
  const rows = data?.items;

  useEffect(() => {
    const refresh = () => setRevision((value) => value + 1);
    window.addEventListener("feedback-created", refresh);
    return () => window.removeEventListener("feedback-created", refresh);
  }, []);

  useEffect(() => {
    if (!highlightedId || !rows?.length || page !== undefined) return;
    const element = document.getElementById("feedback-card-" + highlightedId);
    element?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightedId, page, rows]);

  async function updateStatus(row: FeedbackRow, nextStatus: FeedbackStatus) {
    if (nextStatus === row.status || savingIds.has(row.id)) return;
    setSavingIds((prev) => new Set(prev).add(row.id));

    try {
      await adminRequest("feedbacks/" + row.id, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify({ status: nextStatus }),
      });
      if (filter !== "ALL" && data?.items.length === 1)
        setPage(Math.max(1, data.page - 1));
      setRevision((value) => value + 1);
      const label =
        statusOptions.find((opt) => opt.value === nextStatus)?.label ??
        nextStatus;
      showToast(
        `Đã cập nhật trạng thái phản ánh #${row.id} thành "${label}".`,
        "success",
      );
    } catch (failure) {
      showToast(
        failure instanceof Error
          ? failure.message
          : "Chưa cập nhật được trạng thái.",
        "error",
      );
    } finally {
      setSavingIds((prev) => {
        const copy = new Set(prev);
        copy.delete(row.id);
        return copy;
      });
    }
  }

  async function removeFeedback() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await adminRequest("feedbacks/" + confirmDelete.id, { method: "DELETE" });
      const deletedId = confirmDelete.id;
      setConfirmDelete(undefined);
      if (data && (data.items.length === 1 || deletedId === highlightedId)) {
        setPage(Math.max(1, data.page - (data.items.length === 1 ? 1 : 0)));
      }
      setRevision((value) => value + 1);
      showToast(`Đã xóa phản ánh #${deletedId}.`, "success");
    } catch (failure) {
      showToast(
        failure instanceof Error ? failure.message : "Chưa xóa được phản ánh.",
        "error",
      );
    } finally {
      setDeleting(false);
    }
  }

  const counts = data?.counts;
  const changing = deleting || !!confirmDelete || savingIds.size > 0;

  return (
    <section className={styles.section} aria-labelledby="feedbacks-title">
      <div className={styles.feedbackHeader}>
        <div>
          <h1 id="feedbacks-title">Quản lý phản ánh</h1>
          <p className={styles.feedbackSubtitle}>
            Cập nhật trạng thái xử lý trực tiếp trên từng phản ánh.
          </p>
        </div>
        {counts && (
          <div className={styles.feedbackStats}>
            <span>
              Chờ xử lý: <strong>{counts.pending}</strong>
            </span>
            <span>
              Đang xử lý: <strong>{counts.processing}</strong>
            </span>
            <span>
              Đã giải quyết: <strong>{counts.resolved}</strong>
            </span>
          </div>
        )}
      </div>

      <div className={styles.feedbackToolbar}>
        <div
          className={styles.filterTabs}
          role="tablist"
          aria-label="Lọc phản ánh theo trạng thái"
        >
          {[
            { key: "ALL" as const, label: "Tất cả", count: counts?.all },
            {
              key: "PENDING" as const,
              label: "Chờ xử lý",
              count: counts?.pending,
            },
            {
              key: "PROCESSING" as const,
              label: "Đang xử lý",
              count: counts?.processing,
            },
            {
              key: "RESOLVED" as const,
              label: "Đã giải quyết",
              count: counts?.resolved,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={filter === tab.key}
              data-active={filter === tab.key}
              className={styles.filterTab}
              disabled={changing}
              onClick={() => {
                setFilter(tab.key);
                setPage(1);
              }}
            >
              {tab.label}
              {tab.count !== undefined && ` (${tab.count})`}
            </button>
          ))}
        </div>

        <label className={styles.feedbackSearch}>
          <input
            type="search"
            value={query}
            maxLength={120}
            disabled={changing}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Tìm theo tiêu đề, người gửi, SĐT, địa chỉ…"
            aria-label="Tìm kiếm phản ánh"
          />
        </label>
      </div>

      {error && (
        <p className={forms.error} role="alert">
          {error}
        </p>
      )}

      {confirmDelete && (
        <div className={forms.card} role="alert">
          <p>
            Xác nhận xóa phản ánh <strong>#{confirmDelete.id}</strong> — &ldquo;
            {confirmDelete.title}&rdquo;?
          </p>
          <div className={forms.actions}>
            <button
              type="button"
              className={forms.primary}
              disabled={deleting}
              onClick={() => void removeFeedback()}
            >
              {deleting ? "Đang xóa…" : "Xác nhận xóa"}
            </button>
            <button
              type="button"
              className={forms.secondary}
              disabled={deleting}
              onClick={() => setConfirmDelete(undefined)}
            >
              Hủy
            </button>
          </div>
        </div>
      )}

      {!rows && loading && <p role="status">Đang tải danh sách phản ánh…</p>}
      {rows?.length === 0 && (
        <p className={styles.emptyBox}>Không có phản ánh nào phù hợp.</p>
      )}

      {!!rows?.length && (
        <ul className={styles.feedbackList}>
          {rows.map((row) => {
            const isSaving = savingIds.has(row.id);
            const isHighlighted = highlightedId === row.id;
            const validAttachments = row.imageUrls
              .filter((url) => /^\/feedbacks\/\d+\/images\/\d+$/.test(url))
              .map((url) => "/api/admin" + url);

            return (
              <li
                key={row.id}
                id={"feedback-card-" + row.id}
                className={styles.feedbackCard}
                data-highlighted={isHighlighted}
              >
                <div className={styles.feedbackCardTop}>
                  <div className={styles.feedbackCardHeading}>
                    <span className={styles.feedbackId}>#{row.id}</span>
                    <h2>{row.title}</h2>
                  </div>

                  <div className={styles.feedbackStatusControl}>
                    <label
                      htmlFor={"status-" + row.id}
                      className={styles.statusSelectLabel}
                    >
                      Trạng thái:
                    </label>
                    <select
                      id={"status-" + row.id}
                      value={row.status}
                      disabled={isSaving || loading || !!confirmDelete}
                      data-status={row.status}
                      className={styles.statusSelect}
                      onChange={(event) =>
                        void updateStatus(
                          row,
                          event.target.value as FeedbackStatus,
                        )
                      }
                    >
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className={styles.feedbackContent}>{row.content}</p>

                <div className={styles.feedbackMetaGrid}>
                  <span>
                    <Icon name="people" />
                    <strong>{row.senderName}</strong> · {row.senderPhone}
                  </span>
                  <span>
                    <Icon name="pin" />
                    {row.location}
                  </span>
                  <span>
                    <Icon name="clock" />
                    <time dateTime={row.createdAt}>
                      {dateTimeFormat.format(new Date(row.createdAt))}
                    </time>
                  </span>
                </div>

                {validAttachments.length > 0 && (
                  <div className={styles.feedbackImages}>
                    {validAttachments.map((src, index) => (
                      <button
                        key={src}
                        type="button"
                        className={styles.feedbackThumbBtn}
                        aria-label={`Xem ảnh ${index + 1} của phản ánh #${row.id}`}
                        onClick={() => setPreviewSrc(src)}
                      >
                        <Image
                          src={src}
                          alt={`Ảnh ${index + 1} phản ánh #${row.id}`}
                          width={140}
                          height={100}
                          unoptimized
                        />
                      </button>
                    ))}
                  </div>
                )}

                <div className={styles.feedbackCardActions}>
                  {row.imageUrl && (
                    <a
                      href={row.imageUrl}
                      target="_blank"
                      rel="noreferrer"
                      className={styles.link}
                    >
                      Ảnh bổ sung
                    </a>
                  )}
                  <button
                    type="button"
                    className={styles.deleteBtn}
                    disabled={changing || loading}
                    onClick={() => setConfirmDelete(row)}
                  >
                    Xóa
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {data && (
        <AdminPagination
          page={data.page}
          totalPages={data.totalPages}
          total={data.total}
          unit="phản ánh"
          disabled={changing || loading}
          onPageChange={setPage}
        />
      )}

      {previewSrc && (
        <div
          className={styles.previewBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh phản ánh"
          onClick={(event) => {
            if (event.target === event.currentTarget) setPreviewSrc(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setPreviewSrc(null);
          }}
        >
          <div className={styles.previewDialog}>
            <button
              type="button"
              className={styles.previewClose}
              aria-label="Đóng ảnh"
              autoFocus
              onClick={() => setPreviewSrc(null)}
            >
              <Icon name="close" />
            </button>
            <Image
              src={previewSrc}
              alt="Ảnh đính kèm phản ánh"
              width={1200}
              height={800}
              className={styles.previewImg}
              unoptimized
            />
          </div>
        </div>
      )}
    </section>
  );
}

"use client";

import { useEffect, useState, type ReactNode } from "react";
import forms from "@/app/components/forms.module.css";
import Icon from "@/app/components/ui-icon";
import { safeLinkHref } from "@/app/news-api";
import { adminRequest } from "./admin-request";
import styles from "./admin.module.css";
import type { Row } from "./resource-manager";

const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeZone: "Asia/Ho_Chi_Minh",
});

function resolutionDate(value: Row[string]) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? (
    <time dateTime={value}>{dateFormat.format(new Date(value))}</time>
  ) : null;
}

function PdfViewer({
  source,
  title,
}: {
  source: string | null;
  title: string;
}) {
  const [preview, setPreview] = useState<{ url: string } | { error: string }>();

  useEffect(() => {
    if (!source) return;
    const controller = new AbortController();
    const { signal } = controller;
    let objectUrl: string | undefined;

    async function load(value: string) {
      try {
        if (navigator.pdfViewerEnabled === false) {
          throw new Error("Trình duyệt này chưa hỗ trợ xem PDF trực tiếp.");
        }

        const managed = value.startsWith("/uploads/resolutions/");
        const filename = managed
          ? value.slice("/uploads/resolutions/".length)
          : "";
        const href = safeLinkHref(value);
        if (!href || (managed && !/^[\da-f-]+\.pdf$/.test(filename))) {
          throw new Error("Không tìm thấy tệp PDF hợp lệ cho nghị quyết này.");
        }

        const response = managed
          ? await adminRequest(`resolution-files/${filename}?inline=1`, {
              signal,
            })
          : await fetch(href, { signal, referrerPolicy: "no-referrer" });
        if (!response.ok) throw new Error("Không mở được tệp PDF.");
        const file = await response.blob();
        if ((await file.slice(0, 5).text()) !== "%PDF-")
          throw new Error("Tệp này không phải PDF hợp lệ.");
        if (signal.aborted) return;

        objectUrl = URL.createObjectURL(
          file.slice(0, file.size, "application/pdf"),
        );
        setPreview({ url: `${objectUrl}#toolbar=0&navpanes=0&view=FitH` });
      } catch (failure) {
        if (!signal.aborted) {
          setPreview({
            error:
              failure instanceof Error && !(failure instanceof TypeError)
                ? failure.message
                : "Không mở được tệp PDF. Hãy kiểm tra quyền truy cập tệp.",
          });
        }
      }
    }

    void load(source);
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [source]);

  if (!source)
    return (
      <p className="resolution-pdf-fallback">Nghị quyết này chưa có tệp PDF.</p>
    );
  if (!preview)
    return (
      <p className="resolution-pdf-fallback" role="status">
        Đang mở PDF…
      </p>
    );
  if ("error" in preview)
    return (
      <p className="resolution-pdf-fallback" role="alert">
        {preview.error}
      </p>
    );

  return (
    <div className="resolution-pdf-container">
      <iframe
        src={preview.url}
        title={`PDF nghị quyết ${title}`}
        className="resolution-pdf-frame"
      />
    </div>
  );
}

export default function ResolutionsWorkspace({
  rows,
  disabled,
  pagination,
  onEdit,
  onRemove,
}: {
  rows: Row[];
  disabled: boolean;
  pagination: ReactNode;
  onEdit: (row: Row) => void;
  onRemove: (row: Row) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>();
  const selected = rows.find((row) => row.id === selectedId) ?? rows[0];
  if (!selected) return null;

  const title = String(selected.title ?? "");
  const date = resolutionDate(selected.issuedAt);
  const source = typeof selected.pdfUrl === "string" ? selected.pdfUrl : null;

  return (
    <div className={`resolutions-layout ${styles.resolutionsWorkspace}`}>
      <section className={styles.column} aria-label="Danh sách nghị quyết">
        <ul className="resolutions-list">
          {rows.map((row) => (
            <li
              key={row.id}
              className="panel resolution-card"
              data-selected={selected.id === row.id}
            >
              <button
                type="button"
                className="resolution-select-btn"
                aria-current={selected.id === row.id ? true : undefined}
                onClick={() => setSelectedId(row.id)}
              >
                <span className="icon-tile gold">
                  <Icon name="file" />
                </span>
                <span className="resolution-card-meta">
                  <strong>{row.title}</strong>
                  <small>{resolutionDate(row.issuedAt)}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {pagination}
      </section>

      <section
        className="panel resolution-viewer-panel"
        aria-label="Trình xem PDF nghị quyết"
      >
        <header className="resolution-viewer-header">
          <div>
            <h2>{title}</h2>
            {date && (
              <p className="resolution-viewer-date">Ngày ban hành {date}</p>
            )}
          </div>
          <div className="resolution-viewer-actions">
            <button
              type="button"
              className={forms.secondary}
              disabled={disabled}
              onClick={() => onEdit(selected)}
            >
              Sửa
            </button>
            <button
              type="button"
              className={forms.secondary}
              aria-haspopup="dialog"
              disabled={disabled}
              onClick={() => onRemove(selected)}
            >
              Xóa
            </button>
          </div>
        </header>
        <PdfViewer
          key={JSON.stringify([selected.id, source])}
          source={source}
          title={title}
        />
      </section>
    </div>
  );
}

"use client";

import { useState } from "react";
import { resolutionPdfSrc, type PublicResolution } from "@/app/news-api";
import Icon from "@/app/components/ui-icon";
import { useStoredIds, writeStoredIds } from "@/app/components/use-stored-ids";

const storageKey = "khupho-liked-resolutions";

const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeZone: "Asia/Ho_Chi_Minh",
});

export default function ResolutionsView({
  initialResolutions,
}: {
  initialResolutions: PublicResolution[];
}) {
  const [resolutions, setResolutions] = useState<PublicResolution[]>(initialResolutions);
  const [selectedId, setSelectedId] = useState<string>(initialResolutions[0]?.id ?? "");
  const [pendingIds, setPendingIds] = useState<Set<string>>(() => new Set());
  const likedList = useStoredIds(storageKey);
  const likedIds = new Set(likedList);

  if (!resolutions.length) {
    return <p className="panel notice-panel">Hiện chưa có nghị quyết nào được ban hành.</p>;
  }

  const selected = resolutions.find((item) => item.id === selectedId) ?? resolutions[0];
  const pdfSrc = resolutionPdfSrc(selected.pdfUrl);

  async function toggleLike(id: string) {
    if (pendingIds.has(id)) return;
    const currentlyLiked = likedIds.has(id);
    const nextLiked = new Set(likedIds);
    if (currentlyLiked) nextLiked.delete(id);
    else nextLiked.add(id);

    writeStoredIds(storageKey, nextLiked);
    setPendingIds((prev) => new Set(prev).add(id));
    setResolutions((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              likesCount: Math.max(0, item.likesCount + (currentlyLiked ? -1 : 1)),
            }
          : item,
      ),
    );

    try {
      const response = await fetch(`/api/public/resolutions/${encodeURIComponent(id)}/like`, {
        method: currentlyLiked ? "DELETE" : "POST",
      });
      if (response.ok) {
        const updated = (await response.json()) as { id: string; likesCount: number };
        setResolutions((prev) =>
          prev.map((item) =>
            item.id === updated.id ? { ...item, likesCount: updated.likesCount } : item,
          ),
        );
      } else {
        writeStoredIds(storageKey, likedIds);
        setResolutions((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  likesCount: Math.max(0, item.likesCount + (currentlyLiked ? 1 : -1)),
                }
              : item,
          ),
        );
      }
    } catch {
      writeStoredIds(storageKey, likedIds);
      setResolutions((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                likesCount: Math.max(0, item.likesCount + (currentlyLiked ? 1 : -1)),
              }
            : item,
        ),
      );
    } finally {
      setPendingIds((prev) => {
        const copy = new Set(prev);
        copy.delete(id);
        return copy;
      });
    }
  }

  return (
    <div className="resolutions-layout">
      <section className="resolutions-list-panel" aria-label="Danh sách nghị quyết">
        <ul className="resolutions-list">
          {resolutions.map((resolution) => {
            const isSelected = resolution.id === selected.id;
            const isLiked = likedIds.has(resolution.id);
            return (
              <li
                key={resolution.id}
                className="panel resolution-card"
                data-selected={isSelected}
              >
                <button
                  type="button"
                  className="resolution-select-btn"
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => setSelectedId(resolution.id)}
                >
                  <span className="icon-tile gold">
                    <Icon name="file" />
                  </span>
                  <span className="resolution-card-meta">
                    <strong>{resolution.title}</strong>
                    <small>
                      Ban hành:{" "}
                      <time dateTime={resolution.issuedAt}>
                        {dateFormat.format(new Date(resolution.issuedAt))}
                      </time>
                    </small>
                  </span>
                </button>
                <button
                  type="button"
                  className="like-button"
                  data-liked={isLiked}
                  aria-pressed={isLiked}
                  aria-label={`Thích ${resolution.title} (${resolution.likesCount} lượt thích)`}
                  disabled={pendingIds.has(resolution.id)}
                  onClick={() => void toggleLike(resolution.id)}
                >
                  <Icon name="like" filled={isLiked} />
                  <span>{resolution.likesCount}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel resolution-viewer-panel" aria-label="Trình xem PDF nghị quyết">
        <header className="resolution-viewer-header">
          <div>
            <h2>{selected.title}</h2>
            <p className="resolution-viewer-date">
              Ngày ban hành:{" "}
              <time dateTime={selected.issuedAt}>
                {dateFormat.format(new Date(selected.issuedAt))}
              </time>
            </p>
          </div>
          <div className="resolution-viewer-actions">
            <button
              type="button"
              className="like-button like-button-lg"
              data-liked={likedIds.has(selected.id)}
              aria-pressed={likedIds.has(selected.id)}
              disabled={pendingIds.has(selected.id)}
              onClick={() => void toggleLike(selected.id)}
            >
              <Icon name="like" filled={likedIds.has(selected.id)} />
              <span>{likedIds.has(selected.id) ? "Đã thích" : "Thích"}</span>
              <strong>{selected.likesCount}</strong>
            </button>
            {pdfSrc && (
              <a
                href={pdfSrc}
                target="_blank"
                rel="noreferrer"
                className="button button-secondary resolution-open-link"
              >
                <Icon name="external" /> Mở PDF
              </a>
            )}
          </div>
        </header>

        {pdfSrc ? (
          <div className="resolution-pdf-container">
            <iframe
              key={pdfSrc}
              src={`${pdfSrc}#view=FitH`}
              title={selected.title}
              className="resolution-pdf-frame"
            />
          </div>
        ) : (
          <p className="resolution-pdf-fallback">
            Không tìm thấy tệp PDF hợp lệ cho nghị quyết này.
          </p>
        )}
      </section>
    </div>
  );
}

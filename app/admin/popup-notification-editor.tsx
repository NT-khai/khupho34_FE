"use client";

import { useState, type FormEvent } from "react";
import forms from "@/app/components/forms.module.css";
import Icon from "@/app/components/ui-icon";
import { popupCalendarDate } from "./popup-notification-schedule";
import PopupPreviewCard from "./popup-preview-card";
import { previewUrl } from "./posts/post-media";
import ResourceAsset from "./resource-asset";
import type { Row } from "./resource-manager";
import { resources } from "./resources";
import styles from "./popup-notifications.module.css";

export default function PopupNotificationEditor({
  row,
  busy,
  error,
  onSave,
  onDismiss,
}: {
  row: Row | null;
  busy: boolean;
  error: string;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onDismiss: () => void;
}) {
  const [title, setTitle] = useState(String(row?.title ?? ""));
  const [content, setContent] = useState(String(row?.content ?? ""));
  const [image, setImage] = useState<string | null>(
    typeof row?.imageUrl === "string" ? row.imageUrl : null,
  );
  const [startDate, setStartDate] = useState(() =>
    row
      ? popupCalendarDate(row.startAt)
      : popupCalendarDate(new Date().toISOString()),
  );
  const titleText = row ? "Chỉnh sửa popup" : "Tạo popup";

  return (
    <form className={styles.editor} onSubmit={onSave}>
      <header className={styles.editorHeader}>
        <span className={styles.editorIcon}>
          <Icon name="bell" />
        </span>
        <h2 id="resource-editor-title">{titleText}</h2>
        <button
          type="button"
          className={styles.editorClose}
          aria-label="Đóng biểu mẫu"
          disabled={busy}
          onClick={onDismiss}
        >
          <Icon name="close" />
        </button>
      </header>
      <div className={styles.editorLayout}>
        <fieldset className={styles.editorFields} disabled={busy}>
          <div className={styles.editorSection}>
            <h3>Nội dung</h3>
            <label className={forms.field}>
              Tiêu đề
              <input
                name="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={255}
                placeholder="Ví dụ: Thông báo sinh hoạt khu phố"
                required
              />
            </label>
            <label className={forms.field}>
              Nội dung hiển thị
              <textarea
                name="content"
                rows={3}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                maxLength={2000}
              />
            </label>
            <ResourceAsset
              asset={resources["popup-notifications"].asset}
              value={typeof row?.imageUrl === "string" ? row.imageUrl : null}
              creating={!row}
              onPreviewChange={setImage}
            />
          </div>
          <div className={styles.editorSection}>
            <h3>Lịch hiển thị</h3>
            <div className={styles.dateFields}>
              <label className={forms.field}>
                Ngày bắt đầu
                <input
                  name="startAt"
                  type="date"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  required
                />
              </label>
              <label className={forms.field}>
                Ngày kết thúc
                <input
                  name="endAt"
                  type="date"
                  min={startDate}
                  defaultValue={popupCalendarDate(row?.endAt, true)}
                />
              </label>
            </div>
            <p className={forms.muted}>
              Bỏ trống ngày kết thúc để hiển thị đến khi tắt.
            </p>
            <label className={styles.visibility}>
              <span>Bật hiển thị</span>
              <input
                type="checkbox"
                role="switch"
                name="status"
                defaultChecked={!row || row.status === "active"}
              />
            </label>
          </div>
          {error && (
            <p className={forms.error} role="alert">
              {error}
            </p>
          )}
        </fieldset>
        <aside className={styles.editorPreview} aria-label="Xem trước popup">
          <h3>Xem trước</h3>
          <div className={styles.previewStage}>
            <PopupPreviewCard
              image={previewUrl(image)}
              title={title.trim() || "Tiêu đề popup"}
              content={content.trim()}
            />
          </div>
        </aside>
      </div>
      <footer className={styles.editorFooter}>
        <button
          type="button"
          className={forms.secondary}
          disabled={busy}
          onClick={onDismiss}
        >
          Hủy
        </button>
        <button type="submit" className={forms.primary} disabled={busy}>
          {busy ? "Đang lưu…" : row ? "Lưu thay đổi" : "Tạo popup"}
        </button>
      </footer>
    </form>
  );
}

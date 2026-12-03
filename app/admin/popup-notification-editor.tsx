"use client";

import { useState, type FormEvent } from "react";
import forms from "@/app/components/forms.module.css";
import PopupNotificationCard from "@/app/components/popup-notification-card";
import Icon from "@/app/components/ui-icon";
import PopupNotificationPreview from "./popup-notification-preview";
import { popupCalendarDate } from "./popup-notification-schedule";
import { previewUrl } from "./posts/post-media";
import ResourceAsset from "./resource-asset";
import type { Row } from "./resource-manager";
import { resources } from "./resources";
import RichTextEditor from "./rich-text-editor";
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
  const [previewOpen, setPreviewOpen] = useState(false);
  const [image, setImage] = useState<string | null>(
    typeof row?.imageUrl === "string" ? row.imageUrl : null,
  );
  const [startDate, setStartDate] = useState(() =>
    row
      ? popupCalendarDate(row.startAt)
      : popupCalendarDate(new Date().toISOString()),
  );
  const titleText = row ? "Chỉnh sửa popup" : "Tạo popup";
  const previewTitle = title.trim() || "Tiêu đề popup";
  const previewImage = previewUrl(image);
  const previewContent = content.trim();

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
            <input type="hidden" name="content" value={content} />
            <RichTextEditor
              label="Nội dung hiển thị"
              placeholder="Nhập nội dung thông báo"
              minHeight="10rem"
              initialContent={String(row?.content ?? "")}
              disabled={busy}
              onChange={setContent}
            />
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
          <div className={styles.previewHeading}>
            <h3>Xem trước</h3>
            <button
              type="button"
              className={forms.secondary}
              aria-haspopup="dialog"
              disabled={busy}
              onClick={() => setPreviewOpen(true)}
            >
              Xem kích thước thật
            </button>
          </div>
          <div className={styles.previewStage}>
            <PopupNotificationCard
              image={previewImage}
              title={previewTitle}
              content={previewContent}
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
      {previewOpen && (
        <PopupNotificationPreview
          image={previewImage}
          title={previewTitle}
          content={previewContent}
          onDismiss={() => setPreviewOpen(false)}
        />
      )}
    </form>
  );
}

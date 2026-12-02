"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";
import forms from "@/app/components/forms.module.css";
import Icon from "@/app/components/ui-icon";
import AdminDialog from "./admin-dialog";
import { previewUrl } from "./posts/post-media";
import type { Row } from "./resource-manager";
import styles from "./popup-notifications.module.css";

const scheduleFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

function scheduleText(value: Row[string], empty: string) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value)))
    return empty;
  return <time dateTime={value}>{scheduleFormat.format(new Date(value))}</time>;
}

function statusFor(row: Row, now: number) {
  if (row.status !== "active") return { label: "Đã tắt", tone: "off" };
  if (typeof row.endAt === "string" && Date.parse(row.endAt) <= now)
    return { label: "Hết hiệu lực", tone: "off" };
  if (typeof row.startAt === "string" && Date.parse(row.startAt) > now)
    return { label: "Đã lên lịch", tone: "scheduled" };
  return { label: "Đang hiệu lực", tone: "active" };
}

export default function PopupNotificationsWorkspace({
  rows,
  disabled,
  onEdit,
  onRemove,
}: {
  rows: Row[];
  disabled: boolean;
  onEdit: (row: Row) => void;
  onRemove: (row: Row) => void;
}) {
  const [preview, setPreview] = useState<Row>();
  const [now, setNow] = useState(Date.now);
  const previewTitle = useId();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const previewImage = preview
    ? previewUrl(String(preview.imageUrl ?? ""))
    : null;

  return (
    <>
      <ul className={styles.cards}>
        {rows.map((row) => {
          const image = previewUrl(String(row.imageUrl ?? ""));
          const state = statusFor(row, now);
          const title = String(row.title ?? "");
          return (
            <li className={styles.card} key={row.id}>
              <div className={styles.media}>
                {image ? (
                  <Image
                    src={image}
                    alt=""
                    fill
                    unoptimized
                    sizes="(max-width: 48rem) 100vw, 28rem"
                  />
                ) : (
                  <Icon name="images" />
                )}
              </div>
              <div className={styles.cardBody}>
                <div className={styles.cardHeading}>
                  <h2>{title}</h2>
                  <span className={styles.badge} data-tone={state.tone}>
                    {state.label}
                  </span>
                </div>
                {row.content && <p className={styles.excerpt}>{row.content}</p>}
                <dl className={styles.schedule}>
                  <div>
                    <dt>Bắt đầu</dt>
                    <dd>{scheduleText(row.startAt, "—")}</dd>
                  </div>
                  <div>
                    <dt>Kết thúc</dt>
                    <dd>{scheduleText(row.endAt, "Không giới hạn")}</dd>
                  </div>
                </dl>
                <div className={styles.cardActions}>
                  <button
                    className={forms.secondary}
                    type="button"
                    aria-haspopup="dialog"
                    disabled={disabled}
                    onClick={() => setPreview(row)}
                  >
                    <Icon name="eye" /> Xem trước
                  </button>
                  <button
                    className={forms.secondary}
                    type="button"
                    aria-haspopup="dialog"
                    disabled={disabled}
                    onClick={() => onEdit(row)}
                  >
                    Sửa
                  </button>
                  <button
                    className={styles.remove}
                    type="button"
                    aria-haspopup="dialog"
                    disabled={disabled}
                    onClick={() => onRemove(row)}
                  >
                    Xóa
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {preview && (
        <AdminDialog
          labelledBy={previewTitle}
          className={styles.previewDialog}
          busy={false}
          onDismiss={() => setPreview(undefined)}
        >
          <div className={styles.preview}>
            <button
              className={styles.previewClose}
              type="button"
              aria-label="Đóng xem trước"
              onClick={() => setPreview(undefined)}
            >
              <Icon name="close" />
            </button>
            {previewImage && (
              <Image
                className={styles.previewImage}
                src={previewImage}
                alt=""
                width={640}
                height={800}
                unoptimized
              />
            )}
            <div className={styles.previewBody}>
              <h2 id={previewTitle}>{preview.title}</h2>
              {preview.content && <p>{preview.content}</p>}
              <button
                className={styles.previewDone}
                type="button"
                onClick={() => setPreview(undefined)}
              >
                Đóng
              </button>
            </div>
          </div>
        </AdminDialog>
      )}
    </>
  );
}

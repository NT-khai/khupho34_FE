"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import forms from "@/app/components/forms.module.css";
import Icon from "@/app/components/ui-icon";
import { postExcerpt } from "@/app/post-content";
import PopupNotificationPreview from "./popup-notification-preview";
import { popupCalendarDate } from "./popup-notification-schedule";
import { previewUrl } from "./posts/post-media";
import type { Row } from "./resource-manager";
import styles from "./popup-notifications.module.css";

function scheduleText(value: Row[string], empty: string, exclusive = false) {
  const date = popupCalendarDate(value, exclusive);
  return date ? (
    <time dateTime={date}>{date.split("-").reverse().join("/")}</time>
  ) : (
    empty
  );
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
                {typeof row.content === "string" && row.content && (
                  <p className={styles.excerpt}>{postExcerpt(row.content, 200)}</p>
                )}
                <dl className={styles.schedule}>
                  <div>
                    <dt>Bắt đầu</dt>
                    <dd>{scheduleText(row.startAt, "—")}</dd>
                  </div>
                  <div>
                    <dt>Kết thúc</dt>
                    <dd>{scheduleText(row.endAt, "Không giới hạn", true)}</dd>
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
        <PopupNotificationPreview
          image={previewImage}
          title={String(preview.title ?? "")}
          content={typeof preview.content === "string" ? preview.content : null}
          onDismiss={() => setPreview(undefined)}
        />
      )}
    </>
  );
}

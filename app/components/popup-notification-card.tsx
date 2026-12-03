import Image from "next/image";
import { formattedPostHtml } from "../post-content";
import Icon from "./ui-icon";
import styles from "./popup-notification.module.css";

export default function PopupNotificationCard({
  image,
  title,
  content,
  titleId,
  contentId,
  onDismiss,
}: {
  image: string | null;
  title: string;
  content?: string | null;
  titleId?: string;
  contentId?: string;
  onDismiss?: () => void;
}) {
  const html = content ? formattedPostHtml(content) : null;

  return (
    <div className={styles.card}>
      <header className={styles.header}>
        <h2 id={titleId}>{title}</h2>
        {onDismiss && (
          <button
            className={styles.close}
            type="button"
            aria-label="Đóng thông báo"
            onClick={onDismiss}
          >
            <Icon name="close" />
          </button>
        )}
      </header>
      {(image || content) && (
        <div className={styles.body}>
          {image && (
            <Image
              className={styles.image}
              src={image}
              alt={title}
              width={760}
              height={480}
              unoptimized
            />
          )}
          {content && (html === null ? (
            <p className={styles.message} id={contentId}>{content}</p>
          ) : (
            <div
              className={`${styles.message} post-rich-text`}
              id={contentId}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

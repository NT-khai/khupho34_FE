import Image from "next/image";
import Icon from "@/app/components/ui-icon";
import styles from "./popup-notifications.module.css";

export default function PopupPreviewCard({
  image,
  title,
  content,
  titleId,
  onDismiss,
}: {
  image: string | null;
  title: string;
  content?: string | null;
  titleId?: string;
  onDismiss?: () => void;
}) {
  return (
    <div className={styles.preview}>
      {onDismiss && (
        <button
          className={styles.previewClose}
          type="button"
          aria-label="Đóng xem trước"
          onClick={onDismiss}
        >
          <Icon name="close" />
        </button>
      )}
      {image && (
        <Image
          className={styles.previewImage}
          src={image}
          alt=""
          width={640}
          height={800}
          unoptimized
        />
      )}
      <div className={styles.previewBody} data-closable={!!onDismiss}>
        <h2 id={titleId}>{title}</h2>
        {content && <p>{content}</p>}
        {onDismiss && (
          <button
            className={styles.previewDone}
            type="button"
            onClick={onDismiss}
          >
            Đóng
          </button>
        )}
      </div>
    </div>
  );
}

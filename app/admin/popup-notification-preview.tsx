import { useId } from "react";
import PopupNotificationCard from "@/app/components/popup-notification-card";
import popupStyles from "@/app/components/popup-notification.module.css";
import AdminDialog from "./admin-dialog";

export default function PopupNotificationPreview({
  image,
  title,
  content,
  onDismiss,
}: {
  image: string | null;
  title: string;
  content?: string | null;
  onDismiss: () => void;
}) {
  const titleId = useId();
  const contentId = titleId + "-content";

  return (
    <AdminDialog
      labelledBy={titleId}
      describedBy={content ? contentId : undefined}
      className={popupStyles.dialog}
      busy={false}
      onDismiss={onDismiss}
    >
      <PopupNotificationCard
        image={image}
        title={title}
        content={content}
        titleId={titleId}
        contentId={contentId}
        onDismiss={onDismiss}
      />
    </AdminDialog>
  );
}

"use client";

import { useEffect, useId, useState } from "react";
import { newsImageSrc } from "../news-api";
import PopupNotificationCard from "./popup-notification-card";
import styles from "./popup-notification.module.css";

type Popup = {
  id: string;
  title: string;
  content: string | null;
  imageUrl: string | null;
};

const seenInMemory = new Set<string>();
const keyFor = (id: string) => "khupho-seen-popup:" + id;

function hasSeen(id: string) {
  if (seenInMemory.has(id)) return true;
  try {
    return sessionStorage.getItem(keyFor(id)) === "1";
  } catch {
    return false;
  }
}

function showPopup(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.showModal();
  const id = dialog.dataset.popupId;
  if (id) {
    seenInMemory.add(id);
    try {
      sessionStorage.setItem(keyFor(id), "1");
    } catch {
      // The in-memory record still prevents repeats during client navigation.
    }
  }
  return () => dialog.close();
}

export default function SitePopupNotification() {
  const [popup, setPopup] = useState<Popup | null>(null);
  const titleId = useId();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void fetch("/api/public/popup-notifications/active", {
      cache: "no-store",
      signal,
    })
      .then((response) =>
        response.ok
          ? (response.json() as Promise<{ popup: Popup | null }>)
          : null,
      )
      .then((data) => {
        const active = data?.popup;
        if (!signal.aborted && active?.id && !hasSeen(active.id))
          setPopup(active);
      })
      .catch(() => {
        // The popup is optional, so the rest of the site remains available.
      });
    return () => controller.abort();
  }, []);

  if (!popup) return null;
  const image = newsImageSrc(
    popup.imageUrl,
    "/api/public/popup-notifications/images/",
  );
  const contentId = titleId + "-content";

  return (
    <dialog
      ref={showPopup}
      data-popup-id={popup.id}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={popup.content ? contentId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        setPopup(null);
      }}
    >
      <PopupNotificationCard
        image={image}
        title={popup.title}
        titleId={titleId}
        content={popup.content}
        contentId={contentId}
        onDismiss={() => setPopup(null)}
      />
    </dialog>
  );
}

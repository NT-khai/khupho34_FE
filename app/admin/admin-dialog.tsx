"use client";

import type { ReactNode } from "react";
import styles from "./admin.module.css";

function openDialog(dialog: HTMLDialogElement | null) {
  if (!dialog) return;
  dialog.showModal();
  return () => dialog.close();
}

export default function AdminDialog({
  labelledBy,
  describedBy,
  busy,
  onDismiss,
  children,
  className,
}: {
  labelledBy: string;
  describedBy?: string;
  busy: boolean;
  onDismiss: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <dialog
      className={className ? `${styles.dialog} ${className}` : styles.dialog}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      ref={openDialog}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onDismiss();
      }}
    >
      {children}
    </dialog>
  );
}

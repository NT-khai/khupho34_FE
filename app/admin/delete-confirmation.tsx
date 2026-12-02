"use client";

import { useId, useState } from "react";
import forms from "@/app/components/forms.module.css";
import AdminDialog from "./admin-dialog";
import styles from "./admin.module.css";

export default function DeleteConfirmation({
  message,
  onConfirm,
  onDismiss,
}: {
  message: string;
  onConfirm: () => Promise<void>;
  onDismiss: () => void;
}) {
  const titleId = useId();
  const descriptionId = titleId + "-description";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await onConfirm();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Chưa xóa được dữ liệu.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminDialog
      labelledBy={titleId}
      describedBy={descriptionId}
      busy={busy}
      onDismiss={onDismiss}
    >
      <div className={`${forms.card} ${styles.deleteConfirmation}`}>
        <h2 id={titleId}>Xác nhận xóa</h2>
        <p id={descriptionId}>{message}</p>
        {error && <p className={forms.error} role="alert">{error}</p>}
        <div className={forms.actions}>
          <button
            type="button"
            className={forms.secondary}
            disabled={busy}
            onClick={onDismiss}
          >
            Hủy
          </button>
          <button
            type="button"
            className={forms.primary}
            disabled={busy}
            onClick={() => void confirm()}
          >
            {busy ? "Đang xóa…" : "Xác nhận xóa"}
          </button>
        </div>
      </div>
    </AdminDialog>
  );
}

"use client";

import { useId, useState, type FormEvent } from "react";
import forms from "@/app/components/forms.module.css";
import AdminDialog from "../admin-dialog";
import {
  priorities,
  todayInVietnam,
  type BoardCard,
  type WorkDetails,
} from "./work-schedule-board";

export default function WorkScheduleEditor({
  row,
  onDismiss,
  onSave,
}: {
  row: BoardCard | null;
  onDismiss: () => void;
  onSave: (details: WorkDetails & { workDate: string }) => Promise<void>;
}) {
  const titleId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const title = String(fields.get("title") ?? "").trim();
    const workDate = String(fields.get("workDate") ?? "");
    const startTime = String(fields.get("startTime") ?? "");
    const content = String(fields.get("content") ?? "").trim();
    if (!title) {
      setError("Vui lòng nhập tiêu đề.");
      return;
    }
    if (new TextEncoder().encode(content).length > 65_535) {
      setError("Nội dung quá dài. Vui lòng rút gọn và thử lại.");
      return;
    }

    setError("");
    setBusy(true);
    try {
      await onSave({
        title,
        workDate,
        startTime: startTime || null,
        content: content || null,
        priority: fields.get("priority") as WorkDetails["priority"],
      });
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Chưa lưu được công việc.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminDialog labelledBy={titleId} busy={busy} onDismiss={onDismiss}>
      <form className={forms.card} onSubmit={save}>
        <h2 id={titleId}>{row ? "Chỉnh sửa công việc" : "Thêm công việc"}</h2>
        <fieldset className={forms.stack} disabled={busy}>
          <label className={forms.field}>
            Tiêu đề
            <input
              name="title"
              defaultValue={row?.title}
              required
              maxLength={255}
            />
          </label>
          <div className={forms.grid}>
            <label className={forms.field}>
              Ngày công tác
              <input
                name="workDate"
                type="date"
                defaultValue={row?.workDate ?? todayInVietnam()}
                min="1000-01-01"
                max="9999-12-31"
                required
              />
            </label>
            <label className={forms.field}>
              Giờ bắt đầu
              <input
                name="startTime"
                type="time"
                step={1}
                defaultValue={row?.startTime ?? ""}
              />
            </label>
            <label className={forms.field}>
              Mức ưu tiên
              <select name="priority" defaultValue={row?.priority ?? "medium"}>
                {Object.entries(priorities).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className={forms.field}>
            Nội dung
            <textarea
              name="content"
              rows={4}
              defaultValue={row?.content ?? ""}
            />
          </label>
        </fieldset>
        {error && (
          <p role="alert" className={forms.error}>
            {error}
          </p>
        )}
        <div className={forms.actions}>
          <button type="submit" className={forms.primary} disabled={busy}>
            {busy ? "Đang lưu…" : "Lưu công việc"}
          </button>
          <button
            type="button"
            className={forms.secondary}
            disabled={busy}
            onClick={onDismiss}
          >
            Hủy
          </button>
        </div>
      </form>
    </AdminDialog>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import forms from "@/app/components/forms.module.css";
import { showToast } from "@/app/components/toast";
import type { SiteAppearance } from "@/app/news-api";
import { jsonHeaders } from "@/app/session-api";
import { adminRequest } from "../admin-request";
import { useAdminList } from "../use-admin-list";

const effects: Record<SiteAppearance["effect"], string> = {
  off: "Tắt hiệu ứng",
  spring: "Mùa xuân · Hoa đào và hoa mai",
  autumn: "Mùa thu · Lá vàng",
  winter: "Mùa đông · Tuyết, cây thông và người tuyết",
};

export default function AppearanceForm() {
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const { data, error, loading } = useAdminList<SiteAppearance>(
    "appearance",
    revision,
    "Chưa tải được cài đặt giao diện.",
  );

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || loading) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setSaveError("");
    try {
      await adminRequest("appearance", {
        method: "PUT",
        headers: jsonHeaders,
        body: JSON.stringify({
          effect: form.get("effect"),
          mourning: form.has("mourning"),
        }),
      });
      setRevision((value) => value + 1);
      showToast("Đã lưu giao diện trang công khai.", "success");
    } catch (failure) {
      setSaveError(failure instanceof Error ? failure.message : "Chưa lưu được giao diện.");
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return error ? (
      <div className={forms.actions}>
        <p className={forms.error} role="alert">{error}</p>
        <button type="button" className={forms.secondary} onClick={() => setRevision((value) => value + 1)}>
          Tải lại
        </button>
      </div>
    ) : (
      <p role="status">Đang tải cài đặt giao diện…</p>
    );
  }

  return (
    <form className={forms.card} key={`${data.effect}:${data.mourning}`} onSubmit={save}>
      <fieldset className={forms.stack} disabled={busy || loading}>
        <label className={forms.field}>
          Hiệu ứng trang công khai
          <select name="effect" defaultValue={data.effect}>
            {Object.entries(effects).map(([effect, label]) => (
              <option key={effect} value={effect}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            role="switch"
            name="mourning"
            defaultChecked={data.mourning}
            aria-describedby="mourning-description"
          />{" "}
          Chế độ Quốc tang
        </label>
        <p id="mourning-description" className={forms.muted}>
          Chuyển giao diện trang công khai sang tông trắng đen và tạm dừng hiệu ứng đã chọn.
        </p>
        {saveError && <p className={forms.error} role="alert">{saveError}</p>}
        <button type="submit" className={forms.primary}>
          {busy ? "Đang lưu…" : "Lưu thay đổi"}
        </button>
      </fieldset>
    </form>
  );
}

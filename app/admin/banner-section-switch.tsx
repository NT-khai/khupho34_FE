"use client";

import { useState } from "react";
import forms from "@/app/components/forms.module.css";
import { showToast } from "@/app/components/toast";
import { useStoredIds, writeStoredIds } from "@/app/components/use-stored-ids";
import { jsonHeaders } from "@/app/session-api";
import { adminRequest } from "./admin-request";
import styles from "./admin.module.css";
import { useAdminList } from "./use-admin-list";

type Banner = { id: string; status: "active" | "off" };

const restoreKey = "khupho-home-banner-restore";

export default function BannerSectionSwitch({
  revision,
  disabled,
  onBusyChange,
  onRefresh,
}: {
  revision: number;
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
  onRefresh: () => void;
}) {
  const restoreIds = useStoredIds(restoreKey);
  const [retry, setRetry] = useState<boolean | null>(null);
  const { data, error, loading } = useAdminList<Banner[]>(
    "banners",
    revision,
    "Chưa tải được trạng thái khu vực banner.",
  );
  const visible = data?.some((banner) => banner.status === "active") ?? false;
  const canRestore = data?.some((banner) => restoreIds.includes(banner.id)) ?? false;

  async function update(enabled: boolean) {
    if (disabled || loading) return;
    onBusyChange(true);
    setRetry(null);
    try {
      const response = await adminRequest("banners");
      const banners = (await response.json()) as Banner[];
      const active = banners.filter((banner) => banner.status === "active");
      const targets = enabled
        ? banners.filter((banner) => banner.status === "off" && restoreIds.includes(banner.id))
        : active;

      if (!enabled && targets.length && !writeStoredIds(restoreKey, [
        ...restoreIds,
        ...targets.map((banner) => banner.id),
      ])) {
        throw new Error("Trình duyệt không lưu được danh sách banner để bật lại.");
      }

      const status = enabled ? "active" : "off";
      const changes = await Promise.allSettled(
        targets.map(({ id }) =>
          adminRequest(`banners/${encodeURIComponent(id)}`, {
            method: "PATCH",
            headers: jsonHeaders,
            body: JSON.stringify({ status }),
          }),
        ),
      );
      if (changes.some((result) => result.status === "rejected")) {
        throw new Error("Chưa cập nhật được tất cả banner.");
      }

      if (enabled) writeStoredIds(restoreKey, []);
      showToast(enabled ? "Đã hiện khu vực banner." : "Đã ẩn khu vực banner.", "success");
    } catch (failure) {
      setRetry(enabled);
      showToast(
        failure instanceof Error
          ? failure.message
          : "Chưa cập nhật được trạng thái khu vực banner.",
        "error",
      );
    } finally {
      onRefresh();
      onBusyChange(false);
    }
  }

  return (
    <div className={styles.bannerVisibility}>
      <label className={styles.bannerVisibilityLabel}>
        <span>Hiển thị khu vực banner trên trang chủ</span>
        <input
          type="checkbox"
          role="switch"
          checked={visible}
          disabled={disabled || loading || (!visible && !canRestore)}
          onChange={(event) => void update(event.currentTarget.checked)}
        />
      </label>
      {data?.length && !visible && !canRestore && !loading ? (
        <p className={forms.muted}>Bật banner trong danh sách để hiện khu vực này.</p>
      ) : null}
      {(error || retry !== null) && (
        <div className={forms.actions}>
          {error && <p className={forms.error} role="alert">{error}</p>}
          <button
            type="button"
            className={forms.secondary}
            disabled={disabled || loading}
            onClick={() => {
              if (retry === null) onRefresh();
              else void update(retry);
            }}
          >
            {retry === null ? "Tải lại trạng thái" : "Thử lại cập nhật"}
          </button>
        </div>
      )}
    </div>
  );
}

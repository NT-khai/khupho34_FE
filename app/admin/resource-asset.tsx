"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Icon from "@/app/components/ui-icon";
import forms from "@/app/components/forms.module.css";
import { previewUrl } from "./posts/post-media";
import type { Asset } from "./resources";
import styles from "./admin.module.css";

export function AssetDisplay({
  asset,
  value,
}: {
  asset: Asset;
  value: string | null;
}) {
  const url = previewUrl(value);
  if (!url) return "—";
  return (
    <div className={styles.assetThumbnail}>
      <Image src={url} alt={asset.title} width={128} height={80} unoptimized />
    </div>
  );
}

export default function ResourceAsset({
  asset,
  value,
  creating,
  onPreviewChange,
}: {
  asset: Asset;
  value: string | null;
  creating: boolean;
  onPreviewChange?: (url: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const blob = useRef<string | null>(null);
  const [selected, setSelected] = useState<{
    name: string;
    url: string | null;
  }>();
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState("");
  const pdf = asset.kind === "pdf";
  const imageLabel = asset.field === "logoUrl" ? "logo" : "ảnh";
  const limit = pdf ? 10 : 2;

  useEffect(
    () => () => {
      if (blob.current) URL.revokeObjectURL(blob.current);
    },
    [],
  );

  function fileChanged(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    setError("");
    if (blob.current) URL.revokeObjectURL(blob.current);
    blob.current = null;
    if (!file.size || file.size > limit * 1024 * 1024) {
      event.currentTarget.value = "";
      setSelected(undefined);
      setError("Tệp phải có dung lượng tối đa " + limit + " MiB.");
      onPreviewChange?.(removed ? null : value);
      return;
    }
    setRemoved(false);
    blob.current = pdf ? null : URL.createObjectURL(file);
    setSelected({ name: file.name, url: blob.current });
    onPreviewChange?.(blob.current);
  }

  function clearSelection() {
    if (input.current) input.current.value = "";
    if (blob.current) URL.revokeObjectURL(blob.current);
    blob.current = null;
    setSelected(undefined);
    setError("");
    onPreviewChange?.(removed ? null : value);
  }

  return (
    <section className={styles.assetPanel}>
      <div className={styles.column}>
        <h3>{asset.title}</h3>
        <p className={forms.muted}>
          {pdf ? "PDF" : "Ảnh"} · Tối đa {limit} MiB
        </p>
        <div className={forms.actions}>
          <label className={styles.assetPicker}>
            <Icon name="plus" />
            {pdf ? "Chọn PDF" : "Chọn ảnh từ máy"}
            <input
              ref={input}
              type="file"
              name="file"
              aria-label={asset.title}
              accept={pdf ? "application/pdf,.pdf" : "image/*"}
              required={creating && asset.required}
              onChange={fileChanged}
            />
          </label>
          {selected && (
            <button
              type="button"
              className={forms.secondary}
              onClick={clearSelection}
            >
              Bỏ tệp đã chọn
            </button>
          )}
          {!selected && value && asset.removable && (
            <button
              type="button"
              className={forms.secondary}
              onClick={() => {
                setRemoved(!removed);
                onPreviewChange?.(removed ? value : null);
              }}
            >
              {removed ? `Giữ ${imageLabel} hiện tại` : `Gỡ ${imageLabel}`}
            </button>
          )}
        </div>
        {removed && <input type="hidden" name="removeFile" value="true" />}
        {selected && <p>{selected.name}</p>}
        {pdf && !selected && value && (
          <p className={forms.muted}>Đang dùng tệp PDF hiện tại.</p>
        )}
        {removed && (
          <p className={forms.muted}>Tệp hiện tại sẽ được gỡ khi lưu.</p>
        )}
        {error && (
          <p role="alert" className={forms.error}>
            {error}
          </p>
        )}
      </div>
      {!onPreviewChange &&
        !pdf &&
        !removed &&
        (selected?.url || (!selected && value)) && (
          <AssetDisplay asset={asset} value={selected?.url ?? value} />
        )}
    </section>
  );
}

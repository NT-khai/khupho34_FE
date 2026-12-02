"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Icon from "@/app/components/ui-icon";
import forms from "@/app/components/forms.module.css";
import { previewUrl } from "./posts/post-media";
import type { Asset } from "./resources";
import styles from "./admin.module.css";

function assetUrl(value: string, type: Asset["kind"]): string | null {
  if (type === "pdf" && value.startsWith("/uploads/resolutions/")) {
    const name = value.slice("/uploads/resolutions/".length);
    return /^[\da-f-]+\.pdf$/.test(name) ? "/api/admin/resolution-files/" + name : null;
  }
  return previewUrl(value);
}

export function AssetDisplay({ asset, value }: { asset: Asset; value: string | null }) {
  const url = value ? assetUrl(value, asset.kind) : null;
  if (!url) return "—";
  if (asset.kind === "pdf") return <a className={styles.link} href={url} target="_blank" rel="noreferrer">Mở PDF</a>;
  return <div className={styles.assetThumbnail}><Image src={url} alt={asset.title} width={128} height={80} unoptimized /></div>;
}

export default function ResourceAsset({ asset, value, creating }: { asset: Asset; value: string | null; creating: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const blob = useRef<string | null>(null);
  const [selected, setSelected] = useState<{ name: string; url: string | null }>();
  const [removed, setRemoved] = useState(false);
  const [error, setError] = useState("");
  const pdf = asset.kind === "pdf";
  const limit = pdf ? 10 : 2;

  useEffect(() => () => { if (blob.current) URL.revokeObjectURL(blob.current); }, []);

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
      return;
    }
    setRemoved(false);
    blob.current = pdf ? null : URL.createObjectURL(file);
    setSelected({ name: file.name, url: blob.current });
  }

  function clearSelection() {
    if (input.current) input.current.value = "";
    if (blob.current) URL.revokeObjectURL(blob.current);
    blob.current = null;
    setSelected(undefined);
    setError("");
  }

  return (
    <section className={styles.assetPanel}>
      <div className={styles.column}>
        <h3>{asset.title}</h3>
        <p className={forms.muted}>{pdf ? "PDF" : "Ảnh"} · Tối đa {limit} MiB</p>
        <div className={forms.actions}>
          <label className={styles.assetPicker}>
            <Icon name="plus" />{pdf ? "Chọn PDF" : "Chọn ảnh từ máy"}
            <input ref={input} type="file" name="file" aria-label={asset.title}
              accept={pdf ? "application/pdf,.pdf" : "image/*"}
              required={creating && asset.required} onChange={fileChanged} />
          </label>
          {selected && <button type="button" className={forms.secondary} onClick={clearSelection}>Bỏ tệp đã chọn</button>}
          {!selected && value && asset.removable && <button type="button" className={forms.secondary} onClick={() => setRemoved(!removed)}>
            {removed ? "Giữ logo hiện tại" : "Gỡ logo"}
          </button>}
        </div>
        {removed && <input type="hidden" name="removeFile" value="true" />}
        {selected && <p>{selected.name}</p>}
        {removed && <p className={forms.muted}>Logo sẽ được gỡ khi lưu.</p>}
        {error && <p role="alert" className={forms.error}>{error}</p>}
      </div>
      {selected?.url ? <AssetDisplay asset={asset} value={selected.url} /> :
        !selected && value && !removed ? <AssetDisplay asset={asset} value={value} /> : null}
    </section>
  );
}

"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import styles from "@/app/components/forms.module.css";

const maxBytes = 2 * 1024 * 1024;
const maxImages = 10;

function fileKey(file: File) {
  return [file.name, file.size, file.lastModified].join(":");
}

export default function FeedbackForm() {
  const [location, setLocation] = useState("");
  const [locating, setLocating] = useState(false);
  const [locationStatus, setLocationStatus] = useState("");
  const [images, setImages] = useState<File[]>([]);
  const [imageStatus, setImageStatus] = useState("");
  const [notice, setNotice] = useState<{ text: string; error: boolean }>();
  const [sending, setSending] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  function locate() {
    if (!navigator.geolocation || !window.isSecureContext) {
      setLocationStatus("Không thể dùng GPS trên kết nối này. Bạn có thể nhập địa chỉ.");
      return;
    }
    setLocating(true);
    setLocationStatus("Đang lấy vị trí…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocation(coords.latitude.toFixed(6) + ", " + coords.longitude.toFixed(6));
        setLocationStatus("Đã điền tọa độ GPS. Bạn có thể chỉnh sửa trước khi gửi.");
        setLocating(false);
      },
      () => {
        setLocationStatus("Không lấy được vị trí. Hãy kiểm tra quyền GPS hoặc nhập địa chỉ.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    );
  }

  function addImages(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    const next = [...images];
    const keys = new Set(next.map(fileKey));
    const messages: string[] = [];
    for (const file of selected) {
      if (file.size <= 0 || file.size >= maxBytes) {
        messages.push(file.name + " phải là ảnh có dung lượng nhỏ hơn 2 MB.");
      } else if (!keys.has(fileKey(file))) {
        if (next.length >= maxImages) {
          messages.push("Mỗi phản ánh nhận tối đa 10 ảnh.");
          break;
        }
        keys.add(fileKey(file));
        next.push(file);
      }
    }
    setImages(next);
    setImageStatus(messages.join(" "));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    for (const image of images) data.append("images", image);
    setSending(true);
    setNotice(undefined);
    try {
      const response = await fetch("/api/public/feedbacks", { method: "POST", body: data });
      if (!response.ok) {
        const messages: Record<number, string> = {
          400: "Hãy kiểm tra họ tên, số điện thoại Việt Nam và các trường bắt buộc.",
          409: "Phản ánh này đã được gửi gần đây.",
          413: "Mỗi ảnh và ảnh WebP sau xử lý phải nhỏ hơn 2 MB.",
          415: "Ảnh đính kèm chưa được hỗ trợ. Hãy thử PNG hoặc JPEG.",
          429: "Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau.",
        };
        setNotice({ text: messages[response.status] ?? "Chưa gửi được phản ánh. Vui lòng thử lại.", error: true });
        return;
      }
      const result = await response.json() as { id: string };
      setNotice({ text: "Đã gửi phản ánh. Mã phản ánh của bạn là " + result.id + ".", error: false });
      form.reset();
      setLocation("");
      setLocationStatus("");
      setImages([]);
      setImageStatus("");
    } catch {
      setNotice({ text: "Không kết nối được với máy chủ. Vui lòng thử lại.", error: true });
    } finally {
      setSending(false);
    }
  }

  return (
    <form className={styles.card} onSubmit={submit} aria-labelledby="feedback-form-title">
      <h2 id="feedback-form-title">Gửi phản ánh</h2>
      <fieldset className={styles.stack} disabled={sending}>
        <div className={styles.grid}>
          <label className={styles.field}>Họ và tên<input name="senderName" autoComplete="name" maxLength={150} required /></label>
          <label className={styles.field}>Số điện thoại<input name="senderPhone" type="tel" autoComplete="tel" maxLength={40} required /></label>
        </div>
        <label className={styles.field}>Tiêu đề<input name="title" maxLength={255} required /></label>
        <label className={styles.field}>Nội dung<textarea name="content" rows={5} maxLength={16000} required /></label>
        <div className={styles.stack}>
          <label className={styles.field}>Vị trí<input name="location" value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Địa chỉ hoặc tọa độ GPS" maxLength={255} required /></label>
          <button className={styles.secondary} type="button" onClick={locate} disabled={locating}>
            {locating ? "Đang lấy GPS…" : "Dùng vị trí GPS"}
          </button>
          {locationStatus && <p className={styles.muted} role="status">{locationStatus}</p>}
        </div>
        <div className={styles.stack}>
          <strong>Ảnh đính kèm</strong>
          <p className={styles.muted}>Tối đa 10 ảnh, mỗi ảnh nhỏ hơn 2 MB.</p>
          <input ref={camera} type="file" accept="image/*" capture="environment" aria-label="Ảnh từ camera" onChange={addImages} hidden />
          <input ref={gallery} type="file" accept="image/*" multiple aria-label="Ảnh đã chọn" onChange={addImages} hidden />
          <div className={styles.actions}>
            <button className={styles.secondary} type="button" onClick={() => camera.current?.click()}>Chụp ảnh</button>
            <button className={styles.secondary} type="button" onClick={() => gallery.current?.click()}>Chọn ảnh</button>
          </div>
          {images.length > 0 && <ul className={styles.files}>
            {images.map((file) => <li key={fileKey(file)}>
              <span>{file.name}</span>
              <button type="button" className={styles.secondary} aria-label={"Bỏ ảnh " + file.name}
                onClick={() => {
                  setImages((current) => current.filter((item) => fileKey(item) !== fileKey(file)));
                  setImageStatus("");
                }}>Bỏ</button>
            </li>)}
          </ul>}
          {imageStatus && <p className={styles.error} role="alert">{imageStatus}</p>}
        </div>
        <button className={styles.primary} type="submit" disabled={locating}>{sending ? "Đang gửi…" : "Gửi phản ánh"}</button>
      </fieldset>
      {notice && <p className={notice.error ? styles.error : styles.success} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
    </form>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import forms from "@/app/components/forms.module.css";
import Icon from "@/app/components/ui-icon";

const maxBytes = 2 * 1024 * 1024;
const maxImages = 10;

type AttachedImage = {
  key: string;
  file: File;
  previewUrl: string;
};

function fileKey(file: File) {
  return [file.name, file.size, file.lastModified].join(":");
}

async function canvasToJpegFile(canvas: HTMLCanvasElement): Promise<File | null> {
  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (blob && blob.size > 0 && blob.size < maxBytes) {
      return new File([blob], `camera-${Date.now()}.jpg`, {
        type: "image/jpeg",
        lastModified: Date.now(),
      });
    }
  }
  return null;
}

export default function FeedbackForm() {
  const [location, setLocation] = useState("");
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [images, setImages] = useState<AttachedImage[]>([]);
  const [imageError, setImageError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [successPopup, setSuccessPopup] = useState<{ id: string } | null>(null);
  const [sending, setSending] = useState(false);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [cameraError, setCameraError] = useState("");
  const [cameraReady, setCameraReady] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const previewsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = previewsRef.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  function closeCameraModal() {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
    setCameraError("");
    setCameraOpen(false);
  }

  useEffect(() => {
    if (!cameraOpen) return;

    let cancelled = false;
    const videoEl = videoRef.current;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraOpen(false);
        cameraInputRef.current?.click();
        return;
      }
      try {
        if (streamRef.current) {
          for (const track of streamRef.current.getTracks()) track.stop();
          streamRef.current = null;
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
          audio: false,
        });
        if (cancelled) {
          for (const track of stream.getTracks()) track.stop();
          return;
        }
        streamRef.current = stream;
        if (videoEl) {
          videoEl.srcObject = stream;
          await videoEl.play().catch(() => undefined);
          setCameraReady(true);
        }
      } catch {
        if (!cancelled) {
          setCameraError(
            "Không truy cập được camera. Vui lòng cấp quyền camera hoặc dùng nút Chọn ảnh.",
          );
        }
      }
    }

    void startCamera();
    return () => {
      cancelled = true;
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) track.stop();
        streamRef.current = null;
      }
      if (videoEl) {
        videoEl.srcObject = null;
      }
    };
  }, [cameraOpen, facingMode]);

  function appendFiles(files: File[]) {
    const next = [...images];
    const keys = new Set(next.map((item) => item.key));
    const errors: string[] = [];

    for (const file of files) {
      if (file.size <= 0 || file.size >= maxBytes) {
        errors.push(`${file.name} phải là ảnh có dung lượng nhỏ hơn 2 MB.`);
        continue;
      }
      const key = fileKey(file);
      if (keys.has(key)) continue;
      if (next.length >= maxImages) {
        errors.push("Mỗi phản ánh nhận tối đa 10 ảnh.");
        break;
      }
      const previewUrl = URL.createObjectURL(file);
      previewsRef.current.add(previewUrl);
      keys.add(key);
      next.push({ key, file, previewUrl });
    }

    setImages(next);
    setImageError(errors.join(" "));
  }

  function removeImage(key: string) {
    setImages((current) => {
      const target = current.find((item) => item.key === key);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        previewsRef.current.delete(target.previewUrl);
      }
      return current.filter((item) => item.key !== key);
    });
    setImageError("");
  }

  function clearAllImages() {
    for (const item of images) {
      URL.revokeObjectURL(item.previewUrl);
      previewsRef.current.delete(item.previewUrl);
    }
    setImages([]);
  }

  async function locate() {
    if (!navigator.geolocation || !window.isSecureContext) {
      setLocationError("Không thể dùng GPS trên kết nối này. Vui lòng nhập địa chỉ cụ thể.");
      return;
    }
    setLocating(true);
    setLocationError("");

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const response = await fetch(
            `/api/public/feedbacks/reverse-geocode?lat=${encodeURIComponent(
              coords.latitude.toString(),
            )}&lon=${encodeURIComponent(coords.longitude.toString())}`,
            { cache: "no-store" },
          );
          if (!response.ok) {
            setLocationError(
              "Không tra cứu được địa chỉ từ GPS. Vui lòng nhập địa chỉ cụ thể.",
            );
            return;
          }
          const data = (await response.json()) as { address?: string };
          if (data.address) {
            setLocation(data.address);
            setLocationError("");
          } else {
            setLocationError(
              "Không tìm thấy địa chỉ cụ thể. Vui lòng nhập địa chỉ thủ công.",
            );
          }
        } catch {
          setLocationError(
            "Không tra cứu được địa chỉ từ GPS. Vui lòng nhập địa chỉ cụ thể.",
          );
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocationError(
          "Không lấy được vị trí GPS. Hãy cấp quyền vị trí hoặc nhập địa chỉ cụ thể.",
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 30_000 },
    );
  }

  function addSelectedImages(event: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    appendFiles(selected);
  }

  function openCamera() {
    if (images.length >= maxImages) {
      setImageError("Mỗi phản ánh nhận tối đa 10 ảnh.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      cameraInputRef.current?.click();
      return;
    }
    setCameraReady(false);
    setCameraError("");
    setCameraOpen(true);
  }

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return;

    const maxSide = 1600;
    const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
    const width = Math.round(video.videoWidth * scale);
    const height = Math.round(video.videoHeight * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);

    const file = await canvasToJpegFile(canvas);
    if (!file) {
      setImageError("Ảnh chụp vượt quá dung lượng cho phép (2 MB).");
      closeCameraModal();
      return;
    }
    appendFiles([file]);
    closeCameraModal();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    for (const item of images) data.append("images", item.file);

    setSending(true);
    setSubmitError("");
    setLocationError("");
    setImageError("");

    try {
      const response = await fetch("/api/public/feedbacks", {
        method: "POST",
        body: data,
      });
      if (!response.ok) {
        const messages: Record<number, string> = {
          400: "Hãy kiểm tra họ tên, số điện thoại Việt Nam và các trường bắt buộc.",
          409: "Phản ánh này đã được gửi gần đây.",
          413: "Mỗi ảnh và ảnh WebP sau xử lý phải nhỏ hơn 2 MB.",
          415: "Ảnh đính kèm chưa được hỗ trợ. Hãy thử PNG hoặc JPEG.",
          429: "Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau.",
        };
        setSubmitError(
          messages[response.status] ?? "Chưa gửi được phản ánh. Vui lòng thử lại.",
        );
        return;
      }
      const result = (await response.json()) as { id: string };
      form.reset();
      setLocation("");
      setLocationError("");
      clearAllImages();
      setImageError("");
      setSubmitError("");
      setSuccessPopup({ id: result.id });
    } catch {
      setSubmitError("Không kết nối được với máy chủ. Vui lòng thử lại.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <form className={forms.card} onSubmit={submit} aria-labelledby="feedback-form-title">
        <h2 id="feedback-form-title">Gửi phản ánh</h2>
        <fieldset className={forms.stack} disabled={sending}>
          <div className={forms.grid}>
            <label className={forms.field}>
              Họ và tên
              <input name="senderName" autoComplete="name" maxLength={150} required />
            </label>
            <label className={forms.field}>
              Số điện thoại
              <input name="senderPhone" type="tel" autoComplete="tel" maxLength={40} required />
            </label>
          </div>
          <label className={forms.field}>
            Tiêu đề
            <input name="title" maxLength={255} required />
          </label>
          <label className={forms.field}>
            Nội dung
            <textarea name="content" rows={5} maxLength={16000} required />
          </label>
          <div className={forms.stack}>
            <label className={forms.field}>
              Địa chỉ
              <input
                name="location"
                value={location}
                onChange={(event) => {
                  setLocation(event.target.value);
                  if (locationError) setLocationError("");
                }}
                placeholder="Nhập địa chỉ cụ thể hoặc bấm lấy vị trí GPS"
                maxLength={255}
                required
              />
            </label>
            <button
              className={forms.secondary}
              type="button"
              onClick={() => void locate()}
              disabled={locating}
            >
              <Icon name="pin" />
              <span>{locating ? "Đang xác định địa chỉ…" : "Lấy địa chỉ từ GPS"}</span>
            </button>
            {locationError && (
              <p className={forms.error} role="alert">
                {locationError}
              </p>
            )}
          </div>
          <div className={forms.stack}>
            <strong>Ảnh đính kèm</strong>
            <p className={forms.muted}>Tối đa 10 ảnh, mỗi ảnh nhỏ hơn 2 MB.</p>
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              aria-label="Ảnh từ camera"
              onChange={addSelectedImages}
              hidden
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              aria-label="Ảnh đã chọn"
              onChange={addSelectedImages}
              hidden
            />
            <div className={forms.actions}>
              <button className={forms.secondary} type="button" onClick={openCamera}>
                <Icon name="camera" />
                <span>Chụp ảnh</span>
              </button>
              <button
                className={forms.secondary}
                type="button"
                onClick={() => galleryInputRef.current?.click()}
              >
                <Icon name="images" />
                <span>Chọn ảnh</span>
              </button>
            </div>
            {images.length > 0 && (
              <ul className="feedback-preview-grid">
                {images.map((item) => (
                  <li key={item.key} className="feedback-preview-item">
                    <Image
                      src={item.previewUrl}
                      alt={item.file.name}
                      width={120}
                      height={90}
                      unoptimized
                    />
                    <button
                      type="button"
                      className="feedback-preview-remove"
                      aria-label={`Bỏ ảnh ${item.file.name}`}
                      onClick={() => removeImage(item.key)}
                    >
                      <Icon name="close" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {imageError && (
              <p className={forms.error} role="alert">
                {imageError}
              </p>
            )}
          </div>
          <button className={forms.primary} type="submit" disabled={locating}>
            {sending ? "Đang gửi…" : "Gửi phản ánh"}
          </button>
        </fieldset>
        {submitError && (
          <p className={forms.error} role="alert">
            {submitError}
          </p>
        )}
      </form>

      {cameraOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="camera-modal-title"
          onKeyDown={(event) => {
            if (event.key === "Escape") closeCameraModal();
          }}
        >
          <div className="modal-card camera-modal">
            <header className="modal-header">
              <h3 id="camera-modal-title">Chụp ảnh bằng camera</h3>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Đóng camera"
                onClick={closeCameraModal}
              >
                <Icon name="close" />
              </button>
            </header>
            {cameraError ? (
              <div className="camera-fallback">
                <p className={forms.error}>{cameraError}</p>
                <div className={forms.actions}>
                  <button
                    type="button"
                    className={forms.secondary}
                    onClick={() => {
                      closeCameraModal();
                      cameraInputRef.current?.click();
                    }}
                  >
                    Chọn tệp ảnh thay thế
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="camera-stage">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="camera-video"
                    onLoadedMetadata={() => setCameraReady(true)}
                    onCanPlay={() => setCameraReady(true)}
                  />
                </div>
                <div className="camera-actions">
                  <button
                    type="button"
                    className={forms.secondary}
                    onClick={() => {
                      setCameraReady(false);
                      setFacingMode((mode) =>
                        mode === "environment" ? "user" : "environment",
                      );
                    }}
                  >
                    Đổi camera
                  </button>
                  <button
                    type="button"
                    className={forms.primary}
                    disabled={!cameraReady}
                    onClick={() => void capturePhoto()}
                  >
                    <Icon name="camera" />
                    <span>Chụp ảnh</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {successPopup && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-success-title"
          onKeyDown={(event) => {
            if (event.key === "Escape") setSuccessPopup(null);
          }}
        >
          <div className="modal-card success-modal">
            <span className="success-badge" aria-hidden="true">
              <Icon name="check" />
            </span>
            <h3 id="feedback-success-title">Gửi phản ánh thành công!</h3>
            <p>
              Cảm ơn bạn đã đóng góp ý kiến cho Khu phố 34. Mã phản ánh của bạn là{" "}
              <strong>#{successPopup.id}</strong>.
            </p>
            <button
              type="button"
              className={forms.primary}
              autoFocus
              onClick={() => setSuccessPopup(null)}
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import Icon from "@/app/components/ui-icon";
import { newsImageSrc } from "@/app/news-api";

export default function PostGallery({
  title,
  thumbnailUrl,
  imageUrls,
}: {
  title: string;
  thumbnailUrl: string | null;
  imageUrls: string[];
}) {
  const seen = new Set<string>();
  const images: string[] = [];
  for (const raw of [thumbnailUrl, ...imageUrls]) {
    const src = newsImageSrc(raw);
    if (src && !seen.has(src)) {
      seen.add(src);
      images.push(src);
    }
  }

  const [popupIndex, setPopupIndex] = useState<number | null>(null);

  useEffect(() => {
    if (popupIndex === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPopupIndex(null);
      } else if (event.key === "ArrowLeft") {
        setPopupIndex((current) =>
          current === null ? null : (current - 1 + images.length) % images.length,
        );
      } else if (event.key === "ArrowRight") {
        setPopupIndex((current) =>
          current === null ? null : (current + 1) % images.length,
        );
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [popupIndex, images.length]);

  if (images.length === 0) return null;

  const extraCount = images.length - 1;

  return (
    <div className="post-media">
      <div className="post-hero-image-wrap">
        <button
          type="button"
          className="post-hero-image-btn"
          aria-label={
            extraCount > 0
              ? `Xem toàn bộ ${images.length} hình ảnh của bài viết ${title}`
              : `Phóng to hình ảnh của bài viết ${title}`
          }
          onClick={() => setPopupIndex(0)}
        >
          <Image
            src={images[0]}
            alt={title}
            width={960}
            height={540}
            className="post-hero-image"
            unoptimized={images[0] !== "/logo.webp"}
          />
          {extraCount > 0 && (
            <span className="post-more-images-pill">
              <Icon name="images" />
              <span>+{extraCount} ảnh · Xem tất cả</span>
            </span>
          )}
        </button>
      </div>

      {popupIndex !== null && (
        <div
          className="modal-backdrop gallery-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Thư viện ảnh: ${title}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) setPopupIndex(null);
          }}
        >
          <div className="gallery-modal">
            <header className="gallery-modal-header">
              <span className="gallery-counter">
                Ảnh {popupIndex + 1} / {images.length}
              </span>
              <button
                type="button"
                className="gallery-close-btn"
                aria-label="Đóng trình xem ảnh"
                onClick={() => setPopupIndex(null)}
              >
                <Icon name="close" />
              </button>
            </header>

            <div className="gallery-stage">
              {images.length > 1 && (
                <button
                  type="button"
                  className="gallery-nav-btn gallery-prev"
                  aria-label="Ảnh trước"
                  onClick={() =>
                    setPopupIndex((popupIndex - 1 + images.length) % images.length)
                  }
                >
                  <Icon name="chevronLeft" />
                </button>
              )}

              <Image
                src={images[popupIndex]}
                alt={`${title} - ảnh ${popupIndex + 1}`}
                width={1200}
                height={800}
                className="gallery-stage-img"
                unoptimized={images[popupIndex] !== "/logo.webp"}
              />

              {images.length > 1 && (
                <button
                  type="button"
                  className="gallery-nav-btn gallery-next"
                  aria-label="Ảnh tiếp theo"
                  onClick={() => setPopupIndex((popupIndex + 1) % images.length)}
                >
                  <Icon name="chevronRight" />
                </button>
              )}
            </div>

            {images.length > 1 && (
              <div className="gallery-strip">
                {images.map((src, idx) => (
                  <button
                    key={src}
                    type="button"
                    className="gallery-strip-item"
                    data-active={idx === popupIndex}
                    aria-label={`Chọn ảnh ${idx + 1}`}
                    onClick={() => setPopupIndex(idx)}
                  >
                    <Image
                      src={src}
                      alt=""
                      width={80}
                      height={56}
                      unoptimized={src !== "/logo.webp"}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

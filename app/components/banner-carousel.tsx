"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { newsImageSrc, type PublicBanner } from "../news-api";
import Icon from "./ui-icon";

export default function BannerCarousel({
  banners,
}: {
  banners: PublicBanner[];
}) {
  const valid = banners
    .map((banner) => ({
      ...banner,
      src: newsImageSrc(banner.imageUrl),
    }))
    .filter((item): item is typeof item & { src: string } => item.src !== null);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = valid.length;
  const activeIndex = count > 0 ? index % count : 0;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReduced) return;
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % count);
    }, 4500);
    return () => clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;

  return (
    <section
      className="banner-section"
      aria-label="Hoạt động nổi bật"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="banner-frame panel">
        <div
          className="banner-track"
          style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
        >
          {valid.map((item, itemIndex) => (
            <div className="banner-slide" key={item.id}>
              <Image
                src={item.src}
                alt={`Ảnh hoạt động nổi bật ${itemIndex + 1}`}
                width={1120}
                height={630}
                className="banner-image"
                unoptimized
                priority={itemIndex === 0}
              />
            </div>
          ))}
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              className="banner-control banner-prev"
              aria-label="Banner trước"
              onClick={() =>
                setIndex((current) => (current - 1 + count) % count)
              }
            >
              <Icon name="chevronLeft" />
            </button>
            <button
              type="button"
              className="banner-control banner-next"
              aria-label="Banner tiếp theo"
              onClick={() => setIndex((current) => (current + 1) % count)}
            >
              <Icon name="chevronRight" />
            </button>
            <div
              className="banner-dots"
              role="tablist"
              aria-label="Chọn banner"
            >
              {valid.map((item, itemIndex) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={itemIndex === activeIndex}
                  aria-label={`Banner ${itemIndex + 1}`}
                  className="banner-dot"
                  data-active={itemIndex === activeIndex}
                  onClick={() => setIndex(itemIndex)}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

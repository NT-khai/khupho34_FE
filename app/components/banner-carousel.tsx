"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { newsImageSrc, safeLinkHref, type PublicBanner } from "../news-api";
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
      href: safeLinkHref(banner.linkUrl),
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
      aria-label="Banner thông tin"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="banner-frame panel">
        <div
          className="banner-track"
          style={{ transform: `translate3d(-${activeIndex * 100}%, 0, 0)` }}
        >
          {valid.map((item, itemIndex) => {
            const image = (
              <Image
                src={item.src}
                alt={`Banner Khu phố 34 (${itemIndex + 1})`}
                width={1120}
                height={630}
                className="banner-image"
                unoptimized
                priority={itemIndex === 0}
              />
            );
            return (
              <div className="banner-slide" key={item.id}>
                {item.href ? (
                  item.href.startsWith("/") ? (
                    <Link href={item.href} className="banner-link">
                      {image}
                    </Link>
                  ) : (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className="banner-link"
                    >
                      {image}
                    </a>
                  )
                ) : (
                  image
                )}
              </div>
            );
          })}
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

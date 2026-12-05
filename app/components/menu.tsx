"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import type { LatestPostsPage, NewsCategory } from "../news-api";
import type { PublicContentSnapshot } from "../public-content-cache";
import NewsImage from "./news-image";
import PublicNotifications from "./public-notifications";
import ThemeToggle from "./theme-toggle";
import Icon from "./ui-icon";

const links = [
  ["/", "Trang chủ"],
  ["/gioi-thieu", "Giới thiệu"],
  ["/nghi-quyet", "Nghị quyết"],
  ["/phan-anh", "Phản ánh"],
];

export default function Menu({
  categories,
  latestPosts,
}: {
  categories: NewsCategory[] | null | undefined;
  latestPosts?: PublicContentSnapshot<LatestPostsPage> | null;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const newsRef = useRef<HTMLDetailsElement>(null);
  const newsToggleRef = useRef<HTMLElement>(null);

  function closeNavigation() {
    setOpen(false);
    if (newsRef.current) newsRef.current.open = false;
  }

  return (
    <div
      className="header-navigation"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        if (newsRef.current?.open) {
          newsRef.current.open = false;
          newsToggleRef.current?.focus();
        } else if (open) {
          closeNavigation();
          toggleRef.current?.focus();
        }
      }}
    >
      <button
        ref={toggleRef}
        className="menu-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="site-navigation"
        aria-label={open ? "Đóng menu" : "Mở menu"}
        onClick={() => {
          if (open) closeNavigation();
          else setOpen(true);
        }}
      >
        <Icon name={open ? "close" : "menu"} />
      </button>
      <nav
        id="site-navigation"
        className="site-nav"
        aria-label="Điều hướng chính"
        data-open={open}
      >
        {links.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            onNavigate={closeNavigation}
          >
            {label}
          </Link>
        ))}
        <details
          className="news-menu"
          ref={newsRef}
          onBlur={(event) => {
            if (
              event.relatedTarget &&
              !event.currentTarget.contains(event.relatedTarget)
            ) {
              event.currentTarget.open = false;
            }
          }}
        >
          <summary ref={newsToggleRef}>
            Tin tức <Icon name="chevron" />
          </summary>
          <ul className="news-menu-list">
            {categories?.map(({ slug, name, logoUrl }) => (
              <li key={slug}>
                <Link
                  href={`/tin-tuc/${encodeURIComponent(slug)}`}
                  aria-current={
                    pathname === `/tin-tuc/${encodeURIComponent(slug)}`
                      ? "page"
                      : undefined
                  }
                  onNavigate={closeNavigation}
                >
                  <NewsImage source={logoUrl} size={24} fallback="/logo.webp" />
                  <span>{name}</span>
                </Link>
              </li>
            ))}
            {!categories?.length && (
              <li className="news-menu-status">
                {categories ? "Chưa có danh mục." : "Chưa tải được danh mục."}
              </li>
            )}
          </ul>
        </details>
      </nav>
      <ThemeToggle />
      <PublicNotifications
        initial={latestPosts}
        onNavigate={closeNavigation}
      />
    </div>
  );
}

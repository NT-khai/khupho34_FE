import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { getLatestNews, getNewsCategories } from "../public-content-server";
import HomeClock from "./home-clock";
import Menu from "./menu";

async function NewsMenu() {
  const [categories, latestPostsPage] = await Promise.all([
    getNewsCategories(),
    getLatestNews(1),
  ]);
  return <Menu categories={categories} latestPosts={latestPostsPage} />;
}

export default function Header() {
  return (
    <header id="trang-chu">
      <a className="skip-link" href="#noi-dung">
        Đến nội dung chính
      </a>
      <div className="government-bar">
        <div className="container government-inner">
          <span className="flag" aria-hidden="true">
            ★
          </span>
          <span>Ủy ban nhân dân phường Thủ Đức</span>
        </div>
      </div>
      <div className="site-header">
        <div className="container header-inner">
          <Link href="/" className="brand">
            <Image src="/logo.webp" width={60} height={60} alt="" preload />
            <span>
              <strong>KHU PHỐ 34</strong>
              <small>PHƯỜNG THỦ ĐỨC</small>
            </span>
          </Link>
          <Suspense
            fallback={<div className="header-navigation" aria-hidden="true" />}
          >
            <NewsMenu />
          </Suspense>
          <Suspense fallback={null}>
            <HomeClock />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

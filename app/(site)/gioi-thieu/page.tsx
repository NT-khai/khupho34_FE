import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { NewsMessage } from "@/app/components/news-list";
import OrganizationLinks from "@/app/components/organization-links";

export const metadata: Metadata = {
  title: "Giới thiệu Khu phố 34 | Phường Thủ Đức",
  description: "Tìm hiểu về Khu phố 34, cổng thông tin và các đoàn thể tại phường Thủ Đức.",
};

export default function AboutPage() {
  return (
    <div className="container news-page">
      <nav aria-label="Đường dẫn" className="news-breadcrumb">
        <Link href="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Giới thiệu</span>
      </nav>
      <header className="panel news-heading">
        <Image src="/logo.webp" width={76} height={76} alt="" className="about-logo" />
        <h1>Giới thiệu Khu phố 34</h1>
      </header>
      <section className="panel about-intro" aria-labelledby="about-title">
        <h2 className="section-title" id="about-title">Khu phố 34, phường Thủ Đức</h2>
        <p>Khu phố 34 thuộc phường Thủ Đức. Cổng thông tin khu phố giúp người dân theo dõi thông báo địa phương, tìm hướng dẫn thủ tục hành chính và xem tin tức của các đoàn thể.</p>
        <p>Bạn có thể xem cách liên hệ Ban điều hành Khu phố 34 hoặc UBND phường Thủ Đức tại <Link href="/phan-anh">trang Phản ánh</Link>.</p>
      </section>
      <section aria-labelledby="organization-title">
        <h2 className="section-title" id="organization-title">Đoàn thể khu phố</h2>
        <Suspense fallback={<NewsMessage>Đang tải danh mục…</NewsMessage>}>
          <OrganizationLinks />
        </Suspense>
      </section>
    </div>
  );
}

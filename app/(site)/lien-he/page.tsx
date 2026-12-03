import type { Metadata } from "next";
import Link from "next/link";

const title = "Thông tin liên hệ";

export const metadata: Metadata = {
  title: `${title} | Khu phố 34`,
};

export default function ContactPage() {
  return (
    <div className="container news-page">
      <nav aria-label="Đường dẫn" className="news-breadcrumb">
        <Link href="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{title}</span>
      </nav>
      <header className="panel news-heading">
        <h1>{title}</h1>
      </header>
    </div>
  );
}

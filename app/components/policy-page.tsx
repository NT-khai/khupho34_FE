import Link from "next/link";
import type { ReactNode } from "react";

export default function PolicyPage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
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
      <article className="panel about-intro policy-content">{children}</article>
    </div>
  );
}

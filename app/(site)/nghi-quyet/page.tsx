import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewsMessage } from "@/app/components/news-list";
import Icon from "@/app/components/ui-icon";
import { getPublicResolutions } from "@/app/public-content-server";
import ResolutionsView from "./resolutions-view";

export const metadata: Metadata = {
  title: "Nghị quyết | Khu phố 34",
  description: "Xem trực tiếp các nghị quyết PDF của Khu phố 34, phường Thủ Đức.",
};

async function ResolutionsContent() {
  const resolutions = await getPublicResolutions();
  if (!resolutions) return <NewsMessage>Chưa tải được danh sách nghị quyết.</NewsMessage>;
  return <ResolutionsView initialResolutions={resolutions} />;
}

export default function ResolutionsPage() {
  return (
    <div className="container news-page">
      <nav aria-label="Đường dẫn" className="news-breadcrumb">
        <Link href="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Nghị quyết</span>
      </nav>
      <header className="panel news-heading">
        <span className="icon-tile gold">
          <Icon name="file" />
        </span>
        <h1>Nghị quyết khu phố</h1>
      </header>
      <Suspense fallback={<NewsMessage>Đang tải danh sách nghị quyết…</NewsMessage>}>
        <ResolutionsContent />
      </Suspense>
    </div>
  );
}

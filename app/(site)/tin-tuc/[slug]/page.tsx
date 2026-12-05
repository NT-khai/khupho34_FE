import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import NewsImage from "@/app/components/news-image";
import { NewsMessage } from "@/app/components/news-list";
import { getCategoryNews } from "@/app/public-content-server";
import CategoryNewsView from "./category-news-view";

type NewsPageProps = PageProps<"/tin-tuc/[slug]">;

export async function generateMetadata({ params }: NewsPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = (await getCategoryNews(slug))?.data;
  if (!category) return { title: "Tin tức | Khu phố 34" };
  return {
    title: `Tin tức ${category.name} | Khu phố 34`,
    description: `Tin tức và hoạt động của ${category.name} tại Khu phố 34, phường Thủ Đức.`,
  };
}

export default async function NewsPage({ params }: NewsPageProps) {
  const { slug } = await params;
  const initial = await getCategoryNews(slug);
  if (initial === null) notFound();
  if (!initial) {
    return (
      <div className="container news-page">
        <NewsMessage>Chưa tải được danh mục tin tức.</NewsMessage>
      </div>
    );
  }
  const category = initial.data;

  return (
    <div className="container news-page">
      <nav aria-label="Đường dẫn" className="news-breadcrumb">
        <Link href="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span>Tin tức</span>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{category.name}</span>
      </nav>
      <header className="panel news-heading">
        <NewsImage source={category.logoUrl} size={76} fallback="/logo.webp" />
        <h1>{category.name}</h1>
      </header>
      <section aria-labelledby="latest-news" className="news-feed-section">
        <h2 id="latest-news" className="section-title">Tin tức và hoạt động</h2>
        <CategoryNewsView key={category.slug} slug={category.slug} initial={initial} />
      </section>
    </div>
  );
}

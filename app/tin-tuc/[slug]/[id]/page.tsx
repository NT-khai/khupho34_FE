import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import NewsImage from "../../../components/news-image";
import { NewsDate, NewsMessage } from "../../../components/news-list";
import { getNewsPost, newsCategoryHref } from "../../../news-api";

type NewsPostPageProps = PageProps<"/tin-tuc/[slug]/[id]">;

export async function generateMetadata({ params }: NewsPostPageProps): Promise<Metadata> {
  const { slug, id } = await params;
  const post = await getNewsPost(slug, id);
  return { title: post ? post.title + " | Khu phố 34" : "Tin tức | Khu phố 34" };
}

export default async function NewsPostPage({ params }: NewsPostPageProps) {
  const { slug, id } = await params;
  if (!/^[1-9]\d{0,19}$/.test(id) || BigInt(id) > BigInt("18446744073709551615")) notFound();
  const post = await getNewsPost(slug, id);
  if (post === null) notFound();
  if (!post) {
    return <div className="container news-page"><NewsMessage>Chưa tải được bài viết.</NewsMessage></div>;
  }

  return (
    <div className="container news-page">
      <nav aria-label="Đường dẫn" className="news-breadcrumb">
        <Link href="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <Link href={newsCategoryHref(post.category.slug)}>{post.category.name}</Link>
      </nav>
      <article className="panel news-article">
        <header>
          <h1>{post.title}</h1>
          <p><NewsDate timestamp={post.publishedAt} /></p>
        </header>
        <div className="news-cover">
          <NewsImage source={post.thumbnailUrl} size={960} />
        </div>
        <div className="news-content">{post.content}</div>
        {post.imageUrls.length > 0 && (
          <div className="news-gallery">
            {post.imageUrls.map((source, index) => (
              <NewsImage key={index} source={source} size={520} />
            ))}
          </div>
        )}
      </article>
    </div>
  );
}

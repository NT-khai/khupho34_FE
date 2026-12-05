import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NewsMessage } from "@/app/components/news-list";
import PostArticle from "@/app/components/post-article";
import { newsCategoryHref, newsImageSrc } from "@/app/news-api";
import { getNewsPost } from "@/app/public-content-server";
import PostFooter from "./post-footer";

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
    return (
      <div className="container news-page">
        <NewsMessage>Chưa tải được bài viết.</NewsMessage>
      </div>
    );
  }

  return (
    <div className="container news-page">
      <nav aria-label="Đường dẫn" className="news-breadcrumb">
        <Link href="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <Link href={newsCategoryHref(post.category.slug)}>{post.category.name}</Link>
      </nav>
      <PostArticle
        title={post.title}
        content={post.content}
        imageSources={[post.thumbnailUrl, ...post.imageUrls].map((url) => newsImageSrc(url))}
      >
        <PostFooter
          postId={post.id}
          createdAt={post.publishedAt || post.createdAt}
          initialLikesCount={post.likesCount}
        />
      </PostArticle>
    </div>
  );
}

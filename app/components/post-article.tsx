import type { ReactNode } from "react";
import PostBody from "./post-body";
import PostGallery from "./post-gallery";

export default function PostArticle({
  title,
  content,
  imageSources,
  heading: Heading = "h1",
  children,
}: {
  title: string;
  content: string;
  imageSources: (string | null)[];
  heading?: "h1" | "h3";
  children?: ReactNode;
}) {
  return (
    <article className="panel news-article">
      <header>
        <Heading className="news-article-title">{title}</Heading>
      </header>
      <PostGallery title={title} imageSources={imageSources} />
      <PostBody content={content} />
      {children}
    </article>
  );
}

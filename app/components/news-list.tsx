import Link from "next/link";
import { newsPostHref, type NewsPostSummary } from "../news-api";
import NewsImage from "./news-image";
import Icon from "./ui-icon";

const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeZone: "Asia/Ho_Chi_Minh",
});

export function NewsDate({ timestamp }: { timestamp: string }) {
  return (
    <time dateTime={timestamp}>{dateFormat.format(new Date(timestamp))}</time>
  );
}

export function NewsMessage({ children }: { children: string }) {
  return <p className="panel notice-panel">{children}</p>;
}

function summarize(text?: string) {
  if (!text) return "";
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length > 120 ? clean.slice(0, 120).trimEnd() + "…" : clean;
}

export default function NewsList({
  posts,
}: {
  posts: (NewsPostSummary & {
    categorySlug: string;
    categoryName?: string;
    content?: string;
    commentsCount?: number;
  })[];
}) {
  if (!posts.length)
    return <NewsMessage>Chưa có bài viết được đăng.</NewsMessage>;

  return (
    <ul className="news-list">
      {posts.map((post) => {
        const summary = summarize(post.content);
        return (
          <li key={post.id}>
            <Link
              className="panel notice-panel news-link"
              href={newsPostHref(post.categorySlug, post.id)}
            >
              {post.thumbnailUrl ? (
                <NewsImage
                  source={post.thumbnailUrl}
                  size={64}
                  fallback="/logo.webp"
                />
              ) : (
                <span className="icon-tile red">
                  <Icon name="file" />
                </span>
              )}
              <div className="news-link-body">
                <h3>{post.title}</h3>
                {summary && <p className="news-link-excerpt">{summary}</p>}
                <p className="news-link-meta">
                  {post.categoryName && <>{post.categoryName} · </>}
                  <NewsDate timestamp={post.createdAt || post.publishedAt} />
                  {typeof post.likesCount === "number" && (
                    <> · {post.likesCount} thích</>
                  )}
                  {typeof post.commentsCount === "number" && (
                    <> · {post.commentsCount} bình luận</>
                  )}
                </p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

import Link from "next/link";
import { newsPostHref, type NewsPostSummary } from "../news-api";
import NewsImage from "./news-image";
import Icon from "./ui-icon";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

export function NewsDate({ timestamp }: { timestamp: string }) {
  return <time dateTime={timestamp}>{dateFormat.format(new Date(timestamp))}</time>;
}

export function NewsMessage({ children }: { children: string }) {
  return <p className="panel notice-panel">{children}</p>;
}

export default function NewsList({ posts }: {
  posts: (NewsPostSummary & { categorySlug: string; categoryName?: string })[];
}) {
  if (!posts.length) return <NewsMessage>Chưa có bài viết được đăng.</NewsMessage>;

  return (
    <ul className="news-list">
      {posts.map((post) => (
        <li key={post.id}>
          <Link className="panel notice-panel news-link" href={newsPostHref(post.categorySlug, post.id)}>
            {post.thumbnailUrl
              ? <NewsImage source={post.thumbnailUrl} size={56} fallback="/logo.webp" />
              : <span className="icon-tile red"><Icon name="file" /></span>}
            <div>
              <h3>{post.title}</h3>
              <p>{post.categoryName && <>{post.categoryName} · </>}<NewsDate timestamp={post.publishedAt} /></p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

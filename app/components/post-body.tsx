import { formattedPostHtml } from "../post-content";

export default function PostBody({ content }: { content: string }) {
  const html = formattedPostHtml(content);
  return html === null ? (
    <div className="news-content">{content}</div>
  ) : (
    <div className="news-content post-rich-text" dangerouslySetInnerHTML={{ __html: html }} />
  );
}

import Link from "next/link";
import { newsCategoryHref } from "../news-api";
import { getNewsCategories } from "../public-content-server";
import NewsImage from "./news-image";
import { NewsMessage } from "./news-list";

export default async function OrganizationLinks() {
  const categories = await getNewsCategories();
  if (!categories)
    return <NewsMessage>Chưa tải được danh mục tin tức.</NewsMessage>;
  if (!categories.length)
    return <NewsMessage>Chưa có danh mục tin tức.</NewsMessage>;
  return (
    <ul className="organization-grid">
      {categories.map(({ slug, logoUrl, name }) => (
        <li key={slug}>
          <Link className="panel organization" href={newsCategoryHref(slug)}>
            <NewsImage source={logoUrl} size={54} fallback="/logo.webp" />
            <strong>{name}</strong>
          </Link>
        </li>
      ))}
    </ul>
  );
}

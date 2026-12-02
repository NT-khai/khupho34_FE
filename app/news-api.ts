import { cache } from "react";

export type NewsCategory = {
  slug: string;
  name: string;
  logoUrl: string | null;
};

export type NewsPostSummary = {
  id: string;
  title: string;
  publishedAt: string;
  thumbnailUrl: string | null;
};

type LatestPost = NewsPostSummary & { category: NewsCategory };
type CategoryNews = NewsCategory & { posts: NewsPostSummary[] };
type NewsPost = LatestPost & { content: string; imageUrls: string[] };

const apiOrigin = (process.env.API_ORIGIN || "http://127.0.0.1:3001").replace(/\/$/, "");

// undefined means the API is unavailable. null means it returned a 404.
async function getNews<T>(path: string): Promise<T | null | undefined> {
  try {
    const response = await fetch(apiOrigin + "/public/news" + path, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (response.status === 404) return null;
    if (!response.ok) return undefined;
    return await response.json() as T;
  } catch {
    return undefined;
  }
}

export const getNewsCategories = cache(async () => getNews<NewsCategory[]>("/categories"));
export const getLatestNews = cache(async () => getNews<LatestPost[]>("/posts"));
export const getCategoryNews = cache(async (slug: string) =>
  getNews<CategoryNews>("/categories/" + encodeURIComponent(slug)),
);
export const getNewsPost = cache(async (slug: string, id: string) =>
  getNews<NewsPost>("/categories/" + encodeURIComponent(slug) + "/posts/" + encodeURIComponent(id)),
);

export function newsPostHref(slug: string, id: string): string {
  return "/tin-tuc/" + encodeURIComponent(slug) + "/" + id;
}

export function newsCategoryHref(slug: string): string {
  return "/tin-tuc/" + encodeURIComponent(slug);
}

export function newsImageSrc(value: string | null): string | null {
  const src = value?.trim();
  if (!src || /[\s\\\p{Cc}]/u.test(src)) return null;
  if (src.startsWith("/uploads/post-images/")) {
    const filename = src.slice("/uploads/post-images/".length);
    return /^[\da-f-]+\.webp$/.test(filename) ? "/api/public/news/images/" + filename : null;
  }
  if (src.startsWith("/") && !src.startsWith("//")) return src;
  return /^https?:\/\/[^/]/i.test(src) ? src : null;
}

import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { cache } from "react";
import { getApiOrigin } from "../api-origin";
import { PAGE_DATA_TIMEOUT_MS } from "../request-policy.mjs";
import {
  normalizeCategoryNews,
  normalizeLatestPostsPage,
  type CategoryNews,
  type LatestPost,
  type LatestPostsPage,
  type NewsCategory,
  type NewsPost,
  type PublicBanner,
  type PublicResolution,
  type SiteAppearance,
} from "./news-api";
import {
  PUBLIC_CONTENT_TTL,
  type PublicContentSnapshot,
} from "./public-content-cache";

async function fetchPublic<T>(
  path: string,
): Promise<PublicContentSnapshot<T> | null> {
  const response = await fetch(getApiOrigin() + path, {
    cache: "no-store",
    signal: AbortSignal.timeout(PAGE_DATA_TIMEOUT_MS),
  });
  if (response.status === 404) return null;
  if (!response.ok)
    throw new Error(`Public content request failed (${response.status})`);
  return { data: (await response.json()) as T, fetchedAt: Date.now() };
}

async function fetchCachedPublic<T>(path: string) {
  "use cache";

  cacheLife({
    stale: 30,
    revalidate: PUBLIC_CONTENT_TTL - 1,
    expire: PUBLIC_CONTENT_TTL,
  });
  return fetchPublic<T>(path);
}

// undefined means the API is unavailable. null means it returned a 404.
async function getPublicSnapshot<T>(path: string, useCache = true) {
  await connection();
  try {
    return await (useCache ? fetchCachedPublic<T>(path) : fetchPublic<T>(path));
  } catch {
    return undefined;
  }
}

async function getPublic<T>(path: string, useCache?: boolean) {
  const snapshot = await getPublicSnapshot<T>(path, useCache);
  return snapshot == null ? snapshot : snapshot.data;
}

export const getPublicBanners = cache(() =>
  getPublic<PublicBanner[]>("/public/news/banners"),
);
export const getSiteAppearance = cache(() =>
  getPublic<SiteAppearance>("/public/appearance", false),
);
export const getNewsCategories = cache(() =>
  getPublic<NewsCategory[]>("/public/news/categories"),
);

export const getLatestNews = cache(async (page = 1) => {
  const snapshot = await getPublicSnapshot<LatestPostsPage | LatestPost[]>(
    `/public/news/posts?page=${page}`,
  );
  if (snapshot == null) return snapshot;
  return { ...snapshot, data: normalizeLatestPostsPage(snapshot.data, page) };
});

export const getCategoryNews = cache(async (slug: string, page = 1) => {
  const snapshot = await getPublicSnapshot<CategoryNews>(
    `/public/news/categories/${encodeURIComponent(slug)}?page=${page}`,
  );
  if (snapshot == null) return snapshot;
  return { ...snapshot, data: normalizeCategoryNews(snapshot.data, page) };
});

export const getNewsPost = cache((slug: string, id: string) =>
  getPublic<NewsPost>(
    `/public/news/categories/${encodeURIComponent(slug)}/posts/${encodeURIComponent(id)}`,
  ),
);

export const getPublicResolutions = cache(() =>
  getPublic<PublicResolution[]>("/public/resolutions"),
);

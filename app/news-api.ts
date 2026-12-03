import { cache } from "react";
import { getApiOrigin } from "../api-origin";

export type NewsCategory = {
  slug: string;
  name: string;
  logoUrl: string | null;
};

export type PublicBanner = {
  id: string;
  imageUrl: string;
};

export type SiteAppearance = {
  effect: "off" | "spring" | "autumn" | "winter";
  mourning: boolean;
};

export type PublicResolution = {
  id: string;
  title: string;
  pdfUrl: string;
  likesCount: number;
  issuedAt: string;
  createdAt: string;
};

export type PublicComment = {
  id: string;
  postId: string;
  fullName: string;
  content: string;
  likesCount: number;
  createdAt: string;
};

export type NewsPostSummary = {
  id: string;
  title: string;
  publishedAt: string;
  createdAt: string;
  likesCount: number;
  thumbnailUrl: string | null;
};

export type LatestPost = NewsPostSummary & {
  content: string;
  commentsCount: number;
  category: NewsCategory;
};

export type LatestPostsPage = {
  posts: LatestPost[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type CategoryNews = NewsCategory & {
  posts: NewsPostSummary[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type NewsPost = NewsPostSummary & {
  category: NewsCategory;
  content: string;
  imageUrls: string[];
  comments: PublicComment[];
};

// undefined means the API is unavailable. null means it returned a 404.
async function getPublic<T>(path: string): Promise<T | null | undefined> {
  const apiOrigin = getApiOrigin();
  try {
    const response = await fetch(apiOrigin + path, {
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 404) return null;
    if (!response.ok) return undefined;
    return (await response.json()) as T;
  } catch {
    return undefined;
  }
}

export function normalizeLatestPostsPage(
  raw: LatestPostsPage | LatestPost[],
  requestedPage = 1,
): LatestPostsPage {
  if (Array.isArray(raw)) {
    const pageSize = 5;
    const total = raw.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(Math.max(1, requestedPage), totalPages);
    return {
      posts: raw.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      total,
      totalPages,
    };
  }
  const posts = Array.isArray(raw.posts) ? raw.posts : [];
  const pageSize = raw.pageSize || 5;
  const total = typeof raw.total === "number" ? raw.total : posts.length;
  const totalPages =
    typeof raw.totalPages === "number"
      ? Math.max(1, raw.totalPages)
      : Math.max(1, Math.ceil(total / pageSize));
  const page = typeof raw.page === "number" ? raw.page : 1;
  return { posts, page, pageSize, total, totalPages };
}

export function normalizeCategoryNews(
  raw: CategoryNews | (NewsCategory & { posts?: NewsPostSummary[] }),
  requestedPage = 1,
): CategoryNews {
  const posts = Array.isArray(raw.posts) ? raw.posts : [];
  const record = raw as Partial<CategoryNews>;
  const pageSize = typeof record.pageSize === "number" ? record.pageSize : 5;
  const total = typeof record.total === "number" ? record.total : posts.length;
  const totalPages =
    typeof record.totalPages === "number"
      ? Math.max(1, record.totalPages)
      : Math.max(1, Math.ceil(total / pageSize));
  const page =
    typeof record.page === "number"
      ? record.page
      : Math.min(Math.max(1, requestedPage), totalPages);
  return {
    slug: raw.slug,
    name: raw.name,
    logoUrl: raw.logoUrl,
    posts:
      typeof record.page === "number"
        ? posts
        : posts.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    total,
    totalPages,
  };
}

export const getPublicBanners = cache(async () =>
  getPublic<PublicBanner[]>("/public/news/banners"),
);
export const getSiteAppearance = cache(async () =>
  getPublic<SiteAppearance>("/public/appearance"),
);
export const getNewsCategories = cache(async () =>
  getPublic<NewsCategory[]>("/public/news/categories"),
);
export const getLatestNews = cache(async (page = 1) => {
  const raw = await getPublic<LatestPostsPage | LatestPost[]>(
    "/public/news/posts?page=" + page,
  );
  if (raw === null || raw === undefined) return raw;
  return normalizeLatestPostsPage(raw, page);
});
export const getCategoryNews = cache(async (slug: string) => {
  const raw = await getPublic<CategoryNews>(
    "/public/news/categories/" + encodeURIComponent(slug),
  );
  if (raw === null || raw === undefined) return raw;
  return normalizeCategoryNews(raw, 1);
});
export const getNewsPost = cache(async (slug: string, id: string) =>
  getPublic<NewsPost>(
    "/public/news/categories/" +
      encodeURIComponent(slug) +
      "/posts/" +
      encodeURIComponent(id),
  ),
);
export const getPublicResolutions = cache(async () =>
  getPublic<PublicResolution[]>("/public/resolutions"),
);

export function newsPostHref(slug: string, id: string): string {
  return "/tin-tuc/" + encodeURIComponent(slug) + "/" + id;
}

export function newsCategoryHref(slug: string): string {
  return "/tin-tuc/" + encodeURIComponent(slug);
}

export function newsImageSrc(
  value: string | null,
  uploadBase = "/api/public/news/images/",
): string | null {
  const src = value?.trim();
  if (!src || /[\s\\\p{Cc}]/u.test(src)) return null;
  if (src.startsWith("/uploads/post-images/")) {
    const filename = src.slice("/uploads/post-images/".length);
    return /^[\da-f-]+\.(?:png|webp)$/.test(filename)
      ? uploadBase + filename
      : null;
  }
  if (src.startsWith("/") && !src.startsWith("//")) return src;
  return /^https?:\/\/[^/]/i.test(src) ? src : null;
}

export function resolutionPdfSrc(value: string | null): string | null {
  const src = value?.trim();
  if (!src || /[\s\\\p{Cc}]/u.test(src)) return null;
  if (src.startsWith("/uploads/resolutions/")) {
    const filename = src.slice("/uploads/resolutions/".length);
    return /^[\da-f-]+\.pdf$/.test(filename)
      ? "/api/public/resolutions/files/" + filename
      : null;
  }
  if (src.startsWith("/") && !src.startsWith("//")) return src;
  return /^https?:\/\/[^/]/i.test(src) ? src : null;
}

export function safeLinkHref(value: string | null): string | null {
  const href = value?.trim();
  if (!href || /[\s\\\p{Cc}]/u.test(href)) return null;
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  return /^https?:\/\/[^/]/i.test(href) ? href : null;
}

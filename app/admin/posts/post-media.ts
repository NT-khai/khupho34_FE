export type Post = {
  id: string;
  categoryId: string;
  authorId: string | null;
  title: string;
  content: string;
  thumbnailUrl: string | null;
  imageUrls: string[];
  publishedAt: string;
};

export type PostImage = {
  key: string;
  label: string;
  url: string;
  file?: File;
  inGallery: boolean;
};

export type Category = { id: string; name: string };
export type Author = { id: string; fullName: string };

export function previewUrl(value: string | null): string | null {
  if (!value || /[\s\\\p{Cc}]/u.test(value)) return null;
  if (value.startsWith("/uploads/post-images/")) {
    const filename = value.slice("/uploads/post-images/".length);
    return /^[\da-f-]+\.(?:png|webp)$/.test(filename)
      ? "/api/admin/post-images/" + filename
      : null;
  }
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  return /^https?:\/\/[^/]/i.test(value) || value.startsWith("blob:")
    ? value
    : null;
}

export function startingImages(post: Post | null) {
  const images: PostImage[] = (post?.imageUrls ?? []).map((url, index) => ({
    key: "existing-" + index,
    label: "Ảnh " + (index + 1),
    url,
    inGallery: true,
  }));
  let cover =
    images.find((image) => image.url === post?.thumbnailUrl)?.key ?? null;
  if (!cover && post?.thumbnailUrl) {
    cover = "existing-cover";
    images.unshift({
      key: cover,
      label: "Ảnh bìa hiện tại",
      url: post.thumbnailUrl,
      inGallery: false,
    });
  }
  return { images, cover };
}

export function postEditorForm(
  fields: FormData,
  post: Post | null,
  images: PostImage[],
  cover: string | null,
) {
  const data = new FormData();
  const refs = new Map<string, string | number>();
  let uploadIndex = 0;
  for (const image of images) {
    if (image.file) {
      refs.set(image.key, uploadIndex++);
      data.append("images", image.file);
    } else {
      refs.set(image.key, image.url);
    }
  }
  const payload: Record<string, unknown> = {
    title: String(fields.get("title") ?? "").trim(),
    categoryId: String(fields.get("categoryId") ?? ""),
    content: String(fields.get("content") ?? ""),
  };
  const author = String(fields.get("authorId") ?? "");
  if (author || post) payload.authorId = author || null;
  const gallery = images
    .filter((image) => image.inGallery)
    .map((image) => refs.get(image.key));
  if (!post || JSON.stringify(gallery) !== JSON.stringify(post.imageUrls))
    payload.gallery = gallery;
  const coverRef = cover ? refs.get(cover) : null;
  if (!post || coverRef !== post.thumbnailUrl) payload.cover = coverRef;
  data.set("payload", JSON.stringify(payload));
  return data;
}

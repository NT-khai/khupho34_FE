import Image from "next/image";
import { newsImageSrc } from "../news-api";

export default function NewsImage({
  source,
  size,
  fallback,
}: {
  source: string | null;
  size: number;
  fallback?: string;
}) {
  const src = newsImageSrc(source) ?? fallback;
  if (!src) return null;
  return (
    <Image
      src={src}
      width={size}
      height={size}
      alt=""
      unoptimized={src !== "/logo.webp"}
    />
  );
}

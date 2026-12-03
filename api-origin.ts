export function getApiOrigin(): string {
  const value = process.env.API_ORIGIN?.trim();
  if (!value) throw new Error("API_ORIGIN is required. Set it in .env or in the hosting environment.");

  const url = URL.parse(value);
  if (
    !url ||
    !["http:", "https:"].includes(url.protocol) ||
    url.username || url.password || url.pathname !== "/" || url.search || url.hash
  ) {
    throw new Error("API_ORIGIN must be an HTTP(S) origin without a path, credentials, query, or fragment.");
  }
  return url.origin;
}

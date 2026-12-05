export const PAGE_TIMEOUT_MS = 5_000;
export const PAGE_DATA_TIMEOUT_MS = 4_500;
export const CLIENT_IP_HEADER = "x-khupho-client-ip";

// Keep API requests and asset transfers outside the document deadline.
/** @param {string | undefined} method @param {string} pathname */
export function isPageRequest(method, pathname) {
  return (
    (method === "GET" || method === "HEAD") &&
    !/^\/(?:api|auth|_next)(?:\/|$)/.test(pathname) &&
    !/^\/(?:apple-icon\.png|favicon\.ico|robots\.txt|sitemap\.xml|background(?:_trong_dong(?:_dark)?)?\.(?:webp|jpe?g)|logo(?:-doan|-mattran|-phunu)?\.webp)$/.test(
      pathname,
    )
  );
}

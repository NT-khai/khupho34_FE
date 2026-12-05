import { adminLoginHref, withSession } from "@/app/session-api";
import { PAGE_TIMEOUT_MS } from "../../request-policy.mjs";
import { clearAdminListCache } from "./admin-list-cache";

export async function adminRequest(path: string, options?: RequestInit) {
  const response = await withSession("/api/admin/" + path, options);
  if (response.status === 401 || response.status === 403) {
    clearAdminListCache();
    if (!options?.signal?.aborted)
      window.location.assign(
        adminLoginHref(window.location.pathname, response.status === 403),
      );
    throw new Error("Phiên quản trị đã hết hiệu lực.");
  }
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: "Dữ liệu chưa hợp lệ. Hãy kiểm tra các trường đã nhập.",
      404: "Không tìm thấy dữ liệu.",
      409: "Dữ liệu bị trùng hoặc đang được mục khác sử dụng.",
      413: "Ảnh tải lên vượt quá 2 MB.",
      415: "Định dạng tệp chưa được hỗ trợ.",
      429: "Quá nhiều yêu cầu. Vui lòng thử lại sau.",
    };
    throw new Error(messages[response.status] ?? "Chưa xử lý được yêu cầu.");
  }
  const method = options?.method?.toUpperCase() ?? "GET";
  if (method !== "GET" && method !== "HEAD") clearAdminListCache();
  return response;
}

export async function readAdminJson<T>(path: string, signal: AbortSignal) {
  const timeout = AbortSignal.timeout(PAGE_TIMEOUT_MS);
  try {
    const response = await adminRequest(path, { signal: AbortSignal.any([signal, timeout]) });
    return (await response.json()) as T;
  } catch (error) {
    if (timeout.aborted && !signal.aborted) {
      throw new Error("Tải dữ liệu quá 5 giây. Vui lòng thử lại.");
    }
    throw error;
  }
}

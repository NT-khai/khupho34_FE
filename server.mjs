import { createServer } from "node:http";
import { isIP, SocketAddress } from "node:net";
import { parseArgs } from "node:util";
import next from "next";
import {
  CLIENT_IP_HEADER,
  isPageRequest,
  PAGE_TIMEOUT_MS,
} from "./request-policy.mjs";

process.env.NODE_ENV ||= "production";
process.env.KHU_PHO_NODE_SERVER = "1";

const { values } = parseArgs({
  options: {
    port: { type: "string", short: "p" },
    hostname: { type: "string", short: "H" },
  },
});
const port = Number(values.port ?? process.env.PORT ?? 3000);
const hostname = values.hostname ?? process.env.HOST ?? "0.0.0.0";
if (!Number.isInteger(port) || port < 1 || port > 65_535)
  throw new Error("Invalid frontend port.");
const app = next({ dev: false, hostname, port });
const handle = app.getRequestHandler();
const maxActivePages = 128;
let activePages = 0;

function normalizeIP(value) {
  if (typeof value !== "string") return undefined;
  const address = value.trim();
  const version = isIP(address);
  if (version === 4) return address;
  if (version !== 6 || address.includes("%")) return undefined;

  const canonical = new SocketAddress({ address, family: "ipv6" }).address;
  if (canonical.startsWith("::ffff:")) return canonical.slice(7);

  // Group IPv6 addresses from the same /64 to cover address rotation.
  const [leading, trailing] = canonical.split("::");
  const groups = leading ? leading.split(":") : [];
  if (trailing !== undefined) {
    const tail = trailing ? trailing.split(":") : [];
    groups.push(...Array(8 - groups.length - tail.length).fill("0"), ...tail);
  }
  return groups.slice(0, 4).join(":") + "::";
}

function sendError(response, status, message, retryAfter) {
  if (response.destroyed || response.writableEnded) return;
  if (response.headersSent) {
    response.destroy();
    return;
  }
  response.statusCode = status;
  response.removeHeader("Content-Length");
  response.setHeader("Content-Type", "text/plain; charset=utf-8");
  response.setHeader("Cache-Control", "no-store");
  if (retryAfter) response.setHeader("Retry-After", retryAfter);
  response.end(message);
}

await app.prepare();
const trustedHeader =
  process.env.TRUSTED_CLIENT_IP_HEADER?.trim().toLowerCase();
if (
  trustedHeader &&
  (!/^[a-z0-9-]+$/.test(trustedHeader) || trustedHeader === CLIENT_IP_HEADER)
) {
  throw new Error(
    "TRUSTED_CLIENT_IP_HEADER must name the client IP header set by the ingress.",
  );
}

const server = createServer(
  {
    headersTimeout: 10_000,
    requestTimeout: 120_000,
    connectionsCheckingInterval: 5_000,
  },
  (request, response) => {
    const target = request.url ?? "/";
    const url = URL.parse(
      target.startsWith("/") ? "http://localhost" + target : target,
    );
    if (!url && target !== "*") {
      sendError(response, 400, "Địa chỉ yêu cầu không hợp lệ.");
      return;
    }
    const isPage = isPageRequest(request.method, url?.pathname ?? "/");
    if (isPage && activePages >= maxActivePages) {
      sendError(
        response,
        503,
        "Cổng thông tin đang bận. Vui lòng thử lại.",
        "1",
      );
      return;
    }

    const clientIP =
      (trustedHeader && normalizeIP(request.headers[trustedHeader])) ||
      normalizeIP(request.socket.remoteAddress);
    delete request.headers[CLIENT_IP_HEADER];
    if (clientIP) request.headers[CLIENT_IP_HEADER] = clientIP;

    if (isPage) {
      activePages++;
      const timer = setTimeout(() => {
        sendError(response, 504, "Trang tải quá 5 giây. Vui lòng thử lại.");
      }, PAGE_TIMEOUT_MS);
      response.once("close", () => {
        clearTimeout(timer);
        activePages--;
      });
    }

    void handle(request, response).catch((error) => {
      if (response.destroyed || response.writableEnded) return;
      console.error("Next.js request failed", error);
      sendError(response, 500, "Cổng thông tin gặp lỗi. Vui lòng thử lại.");
    });
  },
);

server.listen(port, hostname, () => {
  console.log(`Khu Pho frontend listening on ${hostname}:${port}`);
});

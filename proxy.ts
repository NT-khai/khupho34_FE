import { type NextRequest, NextResponse } from "next/server";
import { CLIENT_IP_HEADER } from "./request-policy.mjs";

type Limit = { burst: number; perSecond: number };
type Bucket = { tokens: number; updatedAt: number };
type Client = {
  total: Bucket;
  writes: Bucket;
  login: Bucket;
  lastSeen: number;
};

const limits = {
  total: { burst: 60, perSecond: 3 },
  writes: { burst: 12, perSecond: 0.5 },
  login: { burst: 5, perSecond: 5 / 60 },
  global: { burst: 300, perSecond: 50 },
};

const clients = new Map<string, Client>();
const globalBucket: Bucket = { tokens: limits.global.burst, updatedAt: 0 };
const clientLifetime = 2 * 60_000;
const maxTrackedClients = 8_192;
let nextCleanup = 0;

function createClient(now: number): Client {
  return {
    total: { tokens: limits.total.burst, updatedAt: now },
    writes: { tokens: limits.writes.burst, updatedAt: now },
    login: { tokens: limits.login.burst, updatedAt: now },
    lastSeen: now,
  };
}

function refill(bucket: Bucket, limit: Limit, now: number) {
  bucket.tokens = Math.min(
    limit.burst,
    bucket.tokens + ((now - bucket.updatedAt) * limit.perSecond) / 1000,
  );
  bucket.updatedAt = now;
  return bucket.tokens < 1
    ? Math.ceil((1 - bucket.tokens) / limit.perSecond)
    : 0;
}

function reject(request: NextRequest, retryAfter: number) {
  const message = "Quá nhiều yêu cầu. Vui lòng thử lại sau.";
  const options = {
    status: 429,
    headers: { "Cache-Control": "no-store", "Retry-After": String(retryAfter) },
  };
  const pathname = request.nextUrl.pathname;
  if (pathname.startsWith("/api/") || pathname.startsWith("/auth/")) {
    return NextResponse.json({ message }, options);
  }
  return new NextResponse(message, {
    ...options,
    headers: {
      ...options.headers,
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

export function proxy(request: NextRequest) {
  const now = performance.now();
  if (now >= nextCleanup) {
    for (const [key, client] of clients) {
      if (now - client.lastSeen >= clientLifetime) clients.delete(key);
    }
    nextCleanup = now + 10_000;
  }

  const ip =
    process.env.KHU_PHO_NODE_SERVER === "1"
      ? request.headers.get(CLIENT_IP_HEADER)
      : null;
  const existing = ip ? clients.get(ip) : undefined;
  if (ip && !existing && clients.size >= maxTrackedClients)
    return reject(request, 10);

  const client = ip ? (existing ?? createClient(now)) : undefined;
  let sensitiveBucket: Bucket | undefined;
  let retryAfter = 0;
  if (client) {
    retryAfter = refill(client.total, limits.total, now);
    if (
      request.method === "POST" &&
      request.nextUrl.pathname === "/auth/login"
    ) {
      sensitiveBucket = client.login;
      retryAfter = Math.max(
        retryAfter,
        refill(sensitiveBucket, limits.login, now),
      );
    } else if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      sensitiveBucket = client.writes;
      retryAfter = Math.max(
        retryAfter,
        refill(sensitiveBucket, limits.writes, now),
      );
    }
  }
  if (retryAfter) return reject(request, retryAfter);

  retryAfter = refill(globalBucket, limits.global, now);
  if (retryAfter) return reject(request, retryAfter);
  globalBucket.tokens--;

  if (ip && client) {
    client.lastSeen = now;
    client.total.tokens--;
    if (sensitiveBucket) sensitiveBucket.tokens--;
    if (!existing) clients.set(ip, client);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static(?:/|$)|favicon\\.ico$|apple-icon\\.png$|robots\\.txt$|sitemap\\.xml$|background(?:_trong_dong(?:_dark)?)?\\.(?:webp|jpe?g)$|logo(?:-doan|-mattran|-phunu)?\\.webp$).*)",
  ],
};

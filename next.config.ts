import type { NextConfig } from "next";

const apiOrigin = (process.env.API_ORIGIN || "http://127.0.0.1:3001").replace(/\/$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    proxyTimeout: 190_000,
  },
  async rewrites() {
    return [
      ...["login", "me", "refresh"].map((action) => ({
        source: "/auth/" + action,
        destination: apiOrigin + "/auth/" + action,
      })),
      { source: "/api/speech", destination: apiOrigin + "/speech" },
      { source: "/api/public/news/images/:filename", destination: apiOrigin + "/public/news/images/:filename" },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

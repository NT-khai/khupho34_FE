import type { NextConfig } from "next";

const apiOrigin = (process.env.API_ORIGIN || "http://127.0.0.1:3001").replace(/\/$/, "");

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
    proxyTimeout: 190_000,
    proxyClientMaxBodySize: "22mb",
  },
  async rewrites() {
    return [
      ...["login", "me", "refresh", "logout"].map((action) => ({
        source: "/auth/" + action,
        destination: apiOrigin + "/auth/" + action,
      })),
      { source: "/api/speech", destination: apiOrigin + "/speech" },
      { source: "/api/public/news/images/:filename", destination: apiOrigin + "/public/news/images/:filename" },
      { source: "/api/public/feedbacks", destination: apiOrigin + "/public/feedbacks" },
      { source: "/api/admin/post-images/:filename", destination: apiOrigin + "/uploads/post-images/:filename" },
      { source: "/api/admin/resolution-files/:filename", destination: apiOrigin + "/uploads/resolutions/:filename" },
      { source: "/api/admin/notifications", destination: apiOrigin + "/admin/notifications" },
      ...["users", "categories", "posts", "feedbacks", "resolutions", "banners"].map((resource) => ({
        source: "/api/admin/" + resource + "/:path*",
        destination: apiOrigin + "/" + resource + "/:path*",
      })),
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

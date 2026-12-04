import type { NextConfig } from "next";
import { getApiOrigin } from "./api-origin";

const apiOrigin = getApiOrigin();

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
      { source: "/api/public/news/:path*", destination: apiOrigin + "/public/news/:path*" },
      { source: "/api/public/resolutions", destination: apiOrigin + "/public/resolutions" },
      { source: "/api/public/resolutions/:path*", destination: apiOrigin + "/public/resolutions/:path*" },
      { source: "/api/public/feedbacks", destination: apiOrigin + "/public/feedbacks" },
      { source: "/api/public/feedbacks/:path*", destination: apiOrigin + "/public/feedbacks/:path*" },
      { source: "/api/public/popup-notifications/:path*", destination: apiOrigin + "/public/popup-notifications/:path*" },
      { source: "/api/admin/post-images/:filename", destination: apiOrigin + "/uploads/post-images/:filename" },
      { source: "/api/admin/resolution-files/:filename", destination: apiOrigin + "/uploads/resolutions/:filename" },
      { source: "/api/admin/notifications", destination: apiOrigin + "/admin/notifications" },
      { source: "/api/admin/dashboard", destination: apiOrigin + "/admin/dashboard" },
      { source: "/api/admin/appearance", destination: apiOrigin + "/appearance" },
      ...["users", "categories", "posts", "feedbacks", "resolutions", "banners", "popup-notifications", "work-schedules"].map((resource) => ({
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

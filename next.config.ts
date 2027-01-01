import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Leave the bottom-left replay control accessible in local previews.
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [{
      source: "/story/greetings/:file",
      headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
    }];
  },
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

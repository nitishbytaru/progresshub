import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The Fitness app runs on fit.localhost:3000 in dev.
  allowedDevOrigins: ["fit.localhost", "x.localhost", "progresshub.localhost"],
  experimental: {
    // Two root layouts ((main) and (fit)), so unmatched URLs need app/global-not-found.tsx.
    globalNotFound: true,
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

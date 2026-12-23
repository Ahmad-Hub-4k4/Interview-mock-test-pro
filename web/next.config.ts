import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components is off on purpose: every page here shows the logged-in
  // user's own data, so plain dynamic rendering is simpler to understand.
  cacheComponents: false,
  partialPrefetching: false,
  experimental: {
    // CV uploads go through a Server Action. Allow files up to 5 MB (+ form fields).
    serverActions: { bodySizeLimit: "6mb" },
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

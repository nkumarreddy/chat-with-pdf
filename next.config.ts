
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },

  cacheComponents: true,
  partialPrefetching: true,

  serverExternalPackages: [
    "@napi-rs/canvas",
    "pdfjs-dist",
  ],

  outputFileTracingIncludes: {
    "/api/documents": [
      "./node_modules/@napi-rs/**/*",
    ],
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

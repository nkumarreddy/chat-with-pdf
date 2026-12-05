
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },

  cacheComponents: true,
  partialPrefetching: true,

  serverExternalPackages: [
    "@huggingface/transformers",
    "onnxruntime-node",
    "@napi-rs/canvas",
    "pdfjs-dist",
  ],

  outputFileTracingIncludes: {
    "/api/documents": [
      "./node_modules/onnxruntime-node/**/*",
      "./node_modules/@napi-rs/**/*",
    ],
    "/api/chat": [
      "./node_modules/onnxruntime-node/**/*",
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

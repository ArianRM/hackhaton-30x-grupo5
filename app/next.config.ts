import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  /* config options here */
  // NEXT_DIST_DIR lets a verification build run without touching the dev server's .next folder.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  outputFileTracingRoot: path.join(process.cwd(), ".."),
  outputFileTracingIncludes: {
    "/api/**/*": ["../brain/**/*", "../brain/.claude/**/*"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  // The Agent SDK spawns a bundled native Claude Code binary: load it with plain Node require.
  serverExternalPackages: ["@anthropic-ai/claude-agent-sdk"],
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

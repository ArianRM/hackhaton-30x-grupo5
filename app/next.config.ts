import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // NEXT_DIST_DIR lets a verification build run without touching the dev server's .next folder.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  cacheComponents: true,
  partialPrefetching: true,
  // The Agent SDK spawns a bundled native Claude Code binary: load it with plain Node require.
  serverExternalPackages: ["@anthropic-ai/claude-agent-sdk"],
  // On Vercel the server functions only get the files Next traces. brain/ sits outside app/ and is read at
  // runtime (never imported), and the agent's native binary is spawned (never required): include both.
  outputFileTracingRoot: path.join(__dirname, ".."),
  outputFileTracingIncludes: {
    "/api/**/*": [
      "../brain/**/*",
      "../brain/.claude/**/*",
      "./node_modules/@anthropic-ai/claude-agent-sdk/**/*",
      "./node_modules/@anthropic-ai/claude-agent-sdk-linux-*/**/*",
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

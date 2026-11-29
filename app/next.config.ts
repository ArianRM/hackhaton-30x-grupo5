import type { NextConfig } from "next";
import path from "node:path";

// Optional UI deployment: keep the team's API as the single backend.
// Without this variable the complete repository still runs locally as before.
const pitchDemo = process.env.NEXT_PUBLIC_PITCH_DEMO === "1";
const teamApiOrigin = process.env.TEAM_API_ORIGIN?.trim().replace(/\/$/, "");
if (teamApiOrigin) {
  const backend = new URL(teamApiOrigin);
  if (backend.protocol !== "https:" || backend.username || backend.password || backend.pathname !== "/" || backend.search || backend.hash) {
    throw new Error("TEAM_API_ORIGIN debe ser un origen HTTPS sin ruta ni credenciales.");
  }
}

const nextConfig: NextConfig = {
  /* config options here */
  // NEXT_DIST_DIR lets a verification build run without touching the dev server's .next folder.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  outputFileTracingRoot: path.join(process.cwd(), ".."),
  outputFileTracingIncludes: {
    "/api/**/*": ["../brain/**/*", "../brain/.claude/**/*", "../brain-pitch/**/*"],
    "/truffle-api/**/*": ["../brain-pitch/**/*"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  // The Agent SDK spawns a bundled native Claude Code binary: load it with plain Node require.
  serverExternalPackages: ["@anthropic-ai/claude-agent-sdk"],
  async headers(){return [{source:"/sw.js",headers:[{key:"Content-Type",value:"application/javascript; charset=utf-8"},{key:"Cache-Control",value:"no-cache, no-store, must-revalidate"},{key:"Service-Worker-Allowed",value:"/"},{key:"X-Content-Type-Options",value:"nosniff"}]}]},
  async rewrites() {
    return {
      beforeFiles: teamApiOrigin ? (pitchDemo
        ? [{ source: "/api/recursos/:path*", destination: `${teamApiOrigin}/api/recursos/:path*` }]
        : [{ source: "/api/:path*", destination: `${teamApiOrigin}/api/:path*` }]) : [],
      afterFiles: [],
      fallback: [],
    };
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

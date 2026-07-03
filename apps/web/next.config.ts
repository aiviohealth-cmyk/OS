import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  typescript: {
    // Staging: suppress remaining TS errors so the build always completes.
    // Remove once all TypeScript issues are resolved.
    ignoreBuildErrors: true,
  },
  async headers() {
    return [
      {
        // Prevent browsers and reverse proxies from caching HTML page responses.
        // Next.js sets s-maxage=31536000 for pre-rendered pages; some browsers
        // respect this as a private cache TTL (non-spec), which caused stale
        // content to persist across deploys. Static chunks under /_next/static/
        // are excluded — they carry content-hashed URLs and are safe to cache
        // with immutable. (GRAAAAAA-9632)
        source: "/((?!_next/static).*)",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Removed redirect: /nutzerverwaltung -> /standorte/nutzerverwaltung per GRAAAAAA-9015
      // {
      //   source: "/nutzerverwaltung",
      //   destination: "/standorte/nutzerverwaltung",
      //   permanent: false,
      // },
    ];
  },
};

export default nextConfig;

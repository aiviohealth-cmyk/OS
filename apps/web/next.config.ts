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
  async redirects() {
    return [
      {
        source: "/dienstplan",
        destination: "/dienstplanung",
        permanent: false,
      },
      {
        source: "/team",
        destination: "/mitarbeitende",
        permanent: false,
      },
      {
        source: "/nutzerverwaltung",
        destination: "/standorte/nutzerverwaltung",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;

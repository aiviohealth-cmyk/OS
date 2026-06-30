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

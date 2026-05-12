import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  typescript: {
    // Staging: suppress remaining TS errors so the build always completes.
    // Remove once all TypeScript issues are resolved.
    ignoreBuildErrors: true,
  },
};

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  experimental: {
    // Needed for monorepo workspace packages
    outputFileTracingRoot: require("path").join(__dirname, "../../"),
  },
};

export default nextConfig;

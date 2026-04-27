import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    server: {
      deps: {
        // Let Node resolve these natively — Vite can't process their ESM format
        external: [/drizzle-orm/, /postgres/],
      },
    },
  },
});

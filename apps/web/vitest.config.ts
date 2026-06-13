import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    css: false,
    setupFiles: ["./vitest.setup.ts"],
    exclude: [
      // Vitest defaults
      "**/node_modules/**",
      "**/dist/**",
      "**/.{idea,git,cache,output,temp}/**",
      // Playwright e2e tests — run via playwright, not vitest
      "**/e2e/**",
      "**/tests/**",
      // service-recording test requires @tanstack/react-query which is not installed
      "**/billing/__tests__/service-recording.test.tsx",
    ],
    // NODE_ENV=production is set by the container environment; override it so
    // React loads its development build which exports React.act (required by
    // @testing-library/react via react-dom/test-utils in React 19).
    env: {
      NODE_ENV: "test",
    },
  },
  esbuild: {
    jsx: "automatic",
    jsxImportSource: "react",
  },
  resolve: {
    // Use development builds of React packages in tests so React.act is available.
    // React 19 omits act() from the production CJS bundle; @testing-library/react@14
    // calls it via react-dom/test-utils which delegates to React.act.
    conditions: ["development", "browser", "module", "default"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});

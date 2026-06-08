import "@testing-library/jest-dom";

// React 19 compatibility: react-dom/test-utils re-exports React.act but in some
// build configs act is undefined on the React namespace. Patch it before tests run.
import * as React from "react";
import { act } from "react";
if (!(React as { act?: unknown }).act) {
  // biome-ignore lint/suspicious/noExplicitAny: polyfill
  (React as unknown as Record<string, unknown>).act = act;
}

// Polyfill ResizeObserver for recharts
if (typeof ResizeObserver === "undefined") {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

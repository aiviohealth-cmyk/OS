"use client";

import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

interface ScreenshotContextValue {
  isScreenshotMode: boolean;
  setScreenshotMode: (value: boolean) => void;
}

const ScreenshotContext = createContext<ScreenshotContextValue>({
  isScreenshotMode: false,
  setScreenshotMode: () => {},
});

export function ScreenshotProvider({ children }: { children: ReactNode }) {
  const [isScreenshotMode, setScreenshotMode] = useState(false);
  return (
    <ScreenshotContext.Provider value={{ isScreenshotMode, setScreenshotMode }}>
      {children}
    </ScreenshotContext.Provider>
  );
}

export function useScreenshot() {
  return useContext(ScreenshotContext);
}

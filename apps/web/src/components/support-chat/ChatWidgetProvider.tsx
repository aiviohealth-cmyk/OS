"use client";

import { ChatWidget } from "./ChatWidget";
import { ScreenshotProvider } from "./ScreenshotContext";

export function ChatWidgetProvider() {
  return (
    <ScreenshotProvider>
      <ChatWidget />
    </ScreenshotProvider>
  );
}

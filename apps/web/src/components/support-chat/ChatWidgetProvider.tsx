"use client";

import { ScreenshotProvider } from "./ScreenshotContext";
import { ChatWidget } from "./ChatWidget";

export function ChatWidgetProvider() {
  return (
    <ScreenshotProvider>
      <ChatWidget />
    </ScreenshotProvider>
  );
}

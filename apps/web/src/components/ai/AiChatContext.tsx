"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

interface AiChatContextValue {
  isOpen: boolean;
  openChat: () => void;
  closeChat: () => void;
}

const AiChatContext = createContext<AiChatContextValue | null>(null);

export function useAiChat() {
  const ctx = useContext(AiChatContext);
  if (!ctx) {
    throw new Error("useAiChat must be used within AiChatProvider");
  }
  return ctx;
}

export function AiChatProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openChat = useCallback(() => setIsOpen(true), []);
  const closeChat = useCallback(() => setIsOpen(false), []);

  return (
    <AiChatContext.Provider value={{ isOpen, openChat, closeChat }}>
      {children}
    </AiChatContext.Provider>
  );
}

"use client";

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

interface KIAssistantContextValue {
  isOpen: boolean;
  openAssistant: () => void;
  closeAssistant: () => void;
}

const KIAssistantContext = createContext<KIAssistantContextValue | null>(null);

export function useKIAssistant() {
  const ctx = useContext(KIAssistantContext);
  if (!ctx) {
    throw new Error("useKIAssistant must be used within KIAssistantProvider");
  }
  return ctx;
}

export function KIAssistantProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openAssistant = useCallback(() => setIsOpen(true), []);
  const closeAssistant = useCallback(() => setIsOpen(false), []);

  return (
    <KIAssistantContext.Provider value={{ isOpen, openAssistant, closeAssistant }}>
      {children}
    </KIAssistantContext.Provider>
  );
}

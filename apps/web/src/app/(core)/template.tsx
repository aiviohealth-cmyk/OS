"use client";

import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export default function CoreTemplate({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className={cn(
        "page-in transition-all duration-200 ease-out",
        prefersReducedMotion ? "transition-none duration-0" : "opacity-0 translate-y-8",
        "opacity-100 translate-y-0"
      )}
      onTransitionEnd={() => {
        // Trigger any post-transition logic if needed
      }}
    >
      {children}
    </div>
  );
}

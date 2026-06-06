"use client";

import { useEffect, useState } from "react";

export type LoadingTier = "none" | "spinner" | "skeleton" | "skeleton-progress";

/**
 * useLoadingState Hook - Kap.30
 * Manages loading state progression based on duration:
 * <300ms  → none
 * 300ms–2s → spinner
 * 2s–8s   → skeleton
 * >8s     → skeleton + progress bar
 */
export function useLoadingState(startTime: number): LoadingTier {
  const [tier, setTier] = useState<LoadingTier>("none");

  useEffect(() => {
    const now = Date.now();
    const elapsed = now - startTime;

    // Immediate state based on elapsed time
    if (elapsed < 300) {
      setTier("none");
    } else if (elapsed < 2000) {
      setTier("spinner");
    } else if (elapsed < 8000) {
      setTier("skeleton");
    } else {
      setTier("skeleton-progress");
    }

    // Future state transitions
    const t300 = elapsed < 300 ? setTimeout(() => setTier("spinner"), 300 - elapsed) : null;
    const t2000 = elapsed < 2000 ? setTimeout(() => setTier("skeleton"), 2000 - elapsed) : null;
    const t8000 =
      elapsed < 8000 ? setTimeout(() => setTier("skeleton-progress"), 8000 - elapsed) : null;

    return () => {
      if (t300) clearTimeout(t300);
      if (t2000) clearTimeout(t2000);
      if (t8000) clearTimeout(t8000);
    };
  }, [startTime]);

  return tier;
}

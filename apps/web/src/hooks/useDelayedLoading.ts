import { useEffect, useState } from "react";

export type LoadingTier = "none" | "spinner" | "skeleton" | "skeleton-progress";

/**
 * Kap.30 timing thresholds:
 * <300ms  → none
 * 300ms–2s → spinner
 * 2s–8s   → skeleton
 * >8s     → skeleton + progress bar
 */
export function useDelayedLoading(isLoading: boolean): LoadingTier {
  const [tier, setTier] = useState<LoadingTier>("none");

  useEffect(() => {
    if (!isLoading) {
      setTier("none");
      return;
    }

    const t300 = setTimeout(() => setTier("spinner"), 300);
    const t2000 = setTimeout(() => setTier("skeleton"), 2000);
    const t8000 = setTimeout(() => setTier("skeleton-progress"), 8000);

    return () => {
      clearTimeout(t300);
      clearTimeout(t2000);
      clearTimeout(t8000);
    };
  }, [isLoading]);

  return tier;
}

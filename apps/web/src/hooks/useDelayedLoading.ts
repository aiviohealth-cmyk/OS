import { useEffect, useState } from "react";

export type LoadingTier = "none" | "spinner" | "skeleton" | "skeleton-progress";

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

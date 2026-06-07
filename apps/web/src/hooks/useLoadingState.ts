"use client";

import { useEffect, useState } from "react";

export type LoadingState = "idle" | "spinner" | "skeleton" | "skeleton-progress";

export interface UseLoadingStateOptions {
  startTime: number;
  spinnerDelay?: number; // Default: 300ms
  skeletonDelay?: number; // Default: 2000ms
  progressDelay?: number; // Default: 8000ms
}

export function useLoadingState({
  startTime,
  spinnerDelay = 300,
  skeletonDelay = 2000,
  progressDelay = 8000,
}: UseLoadingStateOptions) {
  const [loadingState, setLoadingState] = useState<LoadingState>("idle");

  useEffect(() => {
    const now = Date.now();
    const elapsed = now - startTime;

    if (elapsed < spinnerDelay) {
      const timeoutId = setTimeout(() => {
        setLoadingState("spinner");
      }, spinnerDelay - elapsed);
      return () => clearTimeout(timeoutId);
    }
    if (elapsed < skeletonDelay) {
      setLoadingState("spinner");
    } else if (elapsed < progressDelay) {
      setLoadingState("skeleton");
    } else {
      setLoadingState("skeleton-progress");
    }
  }, [startTime, spinnerDelay, skeletonDelay, progressDelay]);

  return loadingState;
}

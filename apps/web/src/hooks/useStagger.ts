"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "./useReducedMotion";

/**
 * Stagger Hook — BG v1.0.16 Kap.32
 *
 * Items erscheinen einzeln, je 40 ms versetzt
 * Max 8 Items im Stagger — ab 9. Item simultan
 * Animation: opacity 0 → 1, translateY 8px → 0, 200ms ease-out
 *
 * @param itemCount Anzahl der Items
 * @param delay Delay vor Start (Default: 0)
 * @returns Array mit Animation-Style pro Item
 */
export function useStagger(itemCount: number, delay = 0) {
  const prefersReducedMotion = useReducedMotion();
  const [styles, setStyles] = useState<React.CSSProperties[]>([]);

  useEffect(() => {
    if (prefersReducedMotion) {
      // Bei reduced-motion: alle simultan, kein Translate
      setStyles(Array(itemCount).fill({}));
      return;
    }

    const newStyles: React.CSSProperties[] = Array.from({ length: itemCount }, (_, index) => {
      // Max 8 Items im Stagger — ab 9. Item simultan
      const staggerIndex = Math.min(index, 7);
      const staggerDelay = delay + staggerIndex * 40; // 40ms versetzt

      return {
        animation: `stagger-in 200ms ease-out ${staggerDelay}ms both`,
        opacity: 0,
        transform: "translateY(8px)",
      };
    });

    setStyles(newStyles);
  }, [itemCount, delay, prefersReducedMotion]);

  return styles;
}

/**
 * Page Transition Hook — BG v1.0.16 Kap.32
 *
 * Choreographie: Content out → Skeleton in (instant) → Content in
 * Out: 120ms ease-in, opacity 1→0, translateY 0→-8px
 * In: 200ms ease-out, opacity 0→1, translateY 8px→0
 *
 * @param isTransitioning Transition-Status
 * @returns Transition-Style
 */
export function usePageTransition(isTransitioning: boolean) {
  const prefersReducedMotion = useReducedMotion();
  const [style, setStyle] = useState<React.CSSProperties>({});
  const [phase, setPhase] = useState<"in" | "out">("in");

  useEffect(() => {
    if (prefersReducedMotion) {
      // Bei reduced-motion: instant Switch ohne Animation
      setStyle({});
      return;
    }

    if (isTransitioning) {
      setPhase("out");
      setStyle({
        animation: "page-out 120ms ease-in",
      });

      const timer = setTimeout(() => {
        setPhase("in");
        setStyle({
          animation: "page-in 200ms ease-out",
        });
      }, 120);

      return () => clearTimeout(timer);
    }
  }, [isTransitioning, prefersReducedMotion]);

  return { style, phase };
}

export { useReducedMotion };

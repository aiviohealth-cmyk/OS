import type { CSSProperties } from "react";

export const STAGGER_DELAY = 40; // ms
export const STAGGER_MAX_ITEMS = 8;

export function getStaggerStyle(index: number): CSSProperties {
  if (index >= STAGGER_MAX_ITEMS) {
    return { animationDelay: `${STAGGER_MAX_ITEMS * STAGGER_DELAY}ms` };
  }
  return { animationDelay: `${index * STAGGER_DELAY}ms` };
}

export function getStaggerClassName(index: number): string {
  return "stagger-item";
}

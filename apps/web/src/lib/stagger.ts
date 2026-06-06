"use client";

/**
 * Utility to apply staggered animations to a list of items.
 * Applies a delay of 40ms per item, up to a maximum of 8 items.
 * After 8 items, all remaining items appear simultaneously.
 *
 * @param index - The index of the current item in the list
 * @returns The delay in milliseconds for the animation
 */
export function stagger(index: number): number {
  const STAGGER_DELAY = 40; // 40ms delay per item
  const MAX_ITEMS = 8; // Maximum number of items to stagger

  if (index < MAX_ITEMS) {
    return index * STAGGER_DELAY;
  }

  return MAX_ITEMS * STAGGER_DELAY;
}

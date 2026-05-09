"use client";

import type React from "react";

interface DraftBannerProps {
  endActions?: React.ReactNode;
}

export const DraftBanner: React.FC<DraftBannerProps> = ({ endActions }) => (
  // biome-ignore lint/a11y/useSemanticElements: no native HTML equivalent for live-region status banners
  <div
    role="status"
    aria-live="polite"
    className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-800 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-300 md:px-6"
  >
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0 text-amber-500"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
      />
    </svg>
    <span className="flex-1">Entwurf — nicht für Pfleger sichtbar</span>
    {endActions}
  </div>
);

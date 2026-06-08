import React from "react";

export function TourCardSkeleton() {
  return (
    <div className="w-full bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1">
          <div className="skeleton-shimmer h-6 w-20 rounded mb-2" />
          <div className="skeleton-shimmer h-4 w-32 rounded" />
        </div>
        <div className="skeleton-shimmer h-6 w-16 rounded" />
      </div>

      <div className="space-y-2">
        <div className="skeleton-shimmer h-4 w-full rounded" />
        <div className="skeleton-shimmer h-4 w-5/6 rounded" />
        <div className="skeleton-shimmer h-4 w-4/6 rounded" />
      </div>

      <div className="flex items-center justify-between mt-4">
        <div className="skeleton-shimmer h-8 w-24 rounded" />
        <div className="skeleton-shimmer h-8 w-20 rounded" />
      </div>
    </div>
  );
}

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

interface FilterBarProps {
  tourToday?: boolean;
  overdue?: boolean;
  dueSoon?: boolean;
}

export function FilterBar({ tourToday = false, overdue = false, dueSoon = false }: FilterBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateFilters = useCallback(
    (newFilters: Partial<FilterBarProps>) => {
      const params = new URLSearchParams(searchParams);

      if (newFilters.tourToday !== undefined) {
        params.set("tourToday", String(newFilters.tourToday));
      }
      if (newFilters.overdue !== undefined) {
        params.set("overdue", String(newFilters.overdue));
      }
      if (newFilters.dueSoon !== undefined) {
        params.set("dueSoon", String(newFilters.dueSoon));
      }

      router.push(`/dashboard/risiko-cockpit?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const isActive = tourToday || overdue || dueSoon;

  return (
    <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 p-4">
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => updateFilters({ tourToday: !tourToday })}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tourToday
              ? "bg-[var(--brand-ink)] text-white"
              : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
          }`}
        >
          Tour heute
        </button>
        <button
          type="button"
          onClick={() => updateFilters({ overdue: !overdue })}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            overdue
              ? "bg-red-600 text-white"
              : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
          }`}
        >
          Überfällig
        </button>
        <button
          type="button"
          onClick={() => updateFilters({ dueSoon: !dueSoon })}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            dueSoon
              ? "bg-yellow-600 text-white"
              : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700"
          }`}
        >
          Bald fällig
        </button>
        {isActive && (
          <button
            type="button"
            onClick={() => updateFilters({ tourToday: false, overdue: false, dueSoon: false })}
            className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            Zurücksetzen
          </button>
        )}
      </div>
    </div>
  );
}

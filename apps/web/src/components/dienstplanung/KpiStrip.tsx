"use client";

export interface KpiEntry {
  label: string;
  value: string | number;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
}

export interface KpiStripProps {
  entries: KpiEntry[];
  loading?: boolean;
}

const SKELETON_IDS = ["kpi-sk-a", "kpi-sk-b", "kpi-sk-c", "kpi-sk-d"] as const;

export function KpiStrip({ entries, loading = false }: KpiStripProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {SKELETON_IDS.map((id) => (
          <div
            key={id}
            className="bg-white dark:bg-[var(--surface-raised)] rounded-xl shadow border border-gray-100 dark:border-[var(--surface-overlay)] p-4 animate-pulse"
          >
            <div className="h-4 bg-gray-200 dark:bg-[var(--surface-overlay)] rounded w-20 mb-2" />
            <div className="h-8 bg-gray-200 dark:bg-[var(--surface-overlay)] rounded w-16" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      {entries.map((entry) => (
        <div
          key={entry.label}
          className="bg-white dark:bg-[var(--surface-raised)] rounded-xl shadow border border-gray-100 dark:border-[var(--surface-overlay)] p-4"
        >
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">{entry.label}</div>
          <div className="text-2xl font-bold text-gray-900 dark:text-[var(--text-primary)]">
            {entry.value}
          </div>
          {entry.trend && (
            <div
              className={`text-xs mt-1 ${
                entry.trend === "up"
                  ? "text-green-600"
                  : entry.trend === "down"
                    ? "text-red-600"
                    : "text-gray-400"
              }`}
            >
              {entry.trendValue}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

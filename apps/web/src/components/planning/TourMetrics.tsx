import type React from "react";
import type { TourMetricsData } from "@/lib/api/planning";

function fmtMin(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} Min.`;
  return m === 0 ? `${h}h` : `${h}h ${m}Min.`;
}

interface TourMetricsProps {
  metrics: TourMetricsData;
}

export const TourMetrics: React.FC<TourMetricsProps> = ({ metrics }) => {
  const {
    totalDurationMin,
    contactTimeMin,
    travelTimeMin,
    wirtschaftlichkeitPercent,
  } = metrics;

  const effColor =
    wirtschaftlichkeitPercent >= 80
      ? "text-success-600 dark:text-success-400"
      : wirtschaftlichkeitPercent >= 65
        ? "text-accent-600 dark:text-accent-400"
        : "text-error-600 dark:text-error-400";

  return (
    <div
      className="grid grid-cols-4 divide-x divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 text-center"
      aria-label="Tour-Metriken"
    >
      <div className="py-2 px-1">
        <div className="text-xs font-semibold text-slate-900 dark:text-slate-50">
          {fmtMin(totalDurationMin)}
        </div>
        <div className="text-xs text-slate-400">Gesamt</div>
      </div>
      <div className="py-2 px-1">
        <div className="text-xs font-semibold text-slate-900 dark:text-slate-50">
          {fmtMin(contactTimeMin)}
        </div>
        <div className="text-xs text-slate-400">Kontakt</div>
      </div>
      <div className="py-2 px-1">
        <div className="text-xs font-semibold text-slate-900 dark:text-slate-50">
          {fmtMin(travelTimeMin)}
        </div>
        <div className="text-xs text-slate-400">Fahrt</div>
      </div>
      <div className="py-2 px-1">
        <div className={`text-xs font-bold ${effColor}`}>
          {wirtschaftlichkeitPercent}%
        </div>
        <div className="text-xs text-slate-400">Wirtschaftl.</div>
      </div>
    </div>
  );
};

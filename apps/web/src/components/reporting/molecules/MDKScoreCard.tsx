"use client";

import type { MDKResponse } from "@/lib/api/reporting";

interface Props {
  data: MDKResponse;
}

export function MDKScoreCard({ data }: Props) {
  const scoreColor =
    data.score >= 90
      ? "text-green-600"
      : data.score >= 70
        ? "text-amber-600"
        : "text-red-500";
  const barColor =
    data.score >= 90
      ? "bg-green-500"
      : data.score >= 70
        ? "bg-amber-500"
        : "bg-red-500";

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center text-xl flex-shrink-0">
          🏥
        </div>
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-slate-100 text-sm">
            MDK-Vorbereitungs-Report
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Stand: {new Date(data.lastUpdated).toLocaleDateString("de-DE")}
          </p>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Bereitschaftsscore
          </span>
          <span className={`text-lg font-bold ${scoreColor}`}>
            {data.score} %
          </span>
        </div>
        <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
          {/* biome-ignore lint/a11y/useFocusableInteractive: progressbar is a non-interactive ARIA role */}
          <div
            className={`h-full rounded-full ${barColor}`}
            style={{ width: `${data.score}%` }}
            role="progressbar"
            aria-valuenow={data.score}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </div>

      <ul className="space-y-2">
        {data.checklist.map((item) => (
          <li key={item.label} className="flex items-center gap-2.5 text-sm">
            <span
              className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                item.done
                  ? "bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-400"
                  : "bg-slate-100 text-slate-400 dark:bg-slate-700 dark:text-slate-500"
              }`}
              aria-hidden="true"
            >
              {item.done ? "✓" : "○"}
            </span>
            <span
              className={
                item.done
                  ? "text-slate-700 dark:text-slate-300"
                  : "text-slate-400 dark:text-slate-500"
              }
            >
              {item.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

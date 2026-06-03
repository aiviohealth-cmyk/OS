"use client";

import type { MDKResponse } from "@/lib/api/reporting";
import { AIButton } from "@/components/ui/AIButton";

interface Props {
  data: MDKResponse;
}

export function MDKScoreCard({ data }: Props) {
  const scoreColor =
    data.score >= 90
      ? "text-[var(--color-success)]"
      : data.score >= 70
        ? "text-[var(--color-warning)]"
        : "text-[var(--color-danger)]";
  const barColor =
    data.score >= 90
      ? "bg-[var(--color-success)]"
      : data.score >= 70
        ? "bg-[var(--color-warning)]"
        : "bg-[var(--color-danger)]";

  const handleAIAnalysis = () => {
    // TODO: Implement AI analysis trigger
    console.log("Triggering MDK-KI-Analyse...");
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-900/40 flex items-center justify-center text-xl flex-shrink-0">
            🏥
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100 text-sm">
              MDK-Vorbereitungs-Report
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Stand: {new Date(data.lastUpdated).toLocaleDateString("de-DE")}
            </p>
          </div>
        </div>
        <AIButton onClick={handleAIAnalysis} size="sm">
          🤖 KI-Analyse
        </AIButton>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
            Bereitschaftsscore
          </span>
          <span className={`text-lg font-bold ${scoreColor}`}>{data.score} %</span>
        </div>
        <div className="w-full h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full ${barColor}`}
            style={{ width: `${data.score}%` }}
            role="progressbar"
            aria-valuenow={data.score}
            aria-valuemin={0}
            aria-valuemax={100}
            tabIndex={0}
          />
        </div>
      </div>

      <ul className="space-y-2">
        {data.checklist.map((item) => (
          <li key={item.label} className="flex items-center gap-2.5 text-sm">
            <span
              className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${
                item.done
                  ? "bg-[var(--color-success)]/10 text-[var(--color-success)] dark:bg-[var(--color-success)]/20 dark:text-[var(--color-success)]"
                  : "bg-gray-100 text-gray-400 dark:bg-gray-700 dark:text-gray-500"
              }`}
              aria-hidden="true"
            >
              {item.done ? "✓" : "○"}
            </span>
            <span
              className={
                item.done ? "text-gray-700 dark:text-gray-300" : "text-gray-400 dark:text-gray-500"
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

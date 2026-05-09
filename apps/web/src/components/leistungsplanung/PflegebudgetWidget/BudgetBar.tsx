"use client";

import type React from "react";
import { formatEuro } from "@/lib/api/leistungsplanung";

interface BudgetBarProps {
  label: string;
  verplantCents: number;
  gesamtCents: number;
}

export const BudgetBar: React.FC<BudgetBarProps> = ({
  label,
  verplantCents,
  gesamtCents,
}) => {
  const percent =
    gesamtCents > 0 ? Math.min((verplantCents / gesamtCents) * 100, 100) : 0;
  const overflow = gesamtCents > 0 ? (verplantCents / gesamtCents) * 100 : 0;
  const overflowPercent = Math.max(0, overflow - 100);

  const barColor =
    overflow > 100
      ? "bg-error-500 dark:bg-error-600"
      : overflow > 80
        ? "bg-accent-400 dark:bg-accent-500"
        : "bg-success-500 dark:bg-success-600";

  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-caption font-medium text-slate-700 dark:text-slate-300">
          {label}
        </span>
        <span className="text-caption text-slate-500 dark:text-slate-400">
          {formatEuro(verplantCents)} / {formatEuro(gesamtCents)}
        </span>
      </div>
      <div className="h-2 w-full bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${percent}%` }}
          role="progressbar"
          aria-valuenow={Math.round(overflow)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${label}: ${Math.round(overflow)}%`}
          tabIndex={0}
        />
      </div>
      {overflowPercent > 0 && (
        <p className="text-caption text-error-600 dark:text-error-400 mt-0.5 text-right">
          {Math.round(overflow)}% verplant
        </p>
      )}
    </div>
  );
};

BudgetBar.displayName = "BudgetBar";

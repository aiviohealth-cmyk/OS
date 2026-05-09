"use client";

import type React from "react";
import { formatEuro } from "@/lib/api/leistungsplanung";

interface BudgetWarningProps {
  label: string;
  verplantCents: number;
  gesamtCents: number;
}

export const BudgetWarning: React.FC<BudgetWarningProps> = ({
  label,
  verplantCents,
  gesamtCents,
}) => {
  const ueberschreitungCents = verplantCents - gesamtCents;
  if (ueberschreitungCents <= 0) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 px-3 py-2"
    >
      <span
        className="text-error-500 dark:text-error-400 text-sm mt-0.5"
        aria-hidden="true"
      >
        ✕
      </span>
      <p className="text-caption text-error-800 dark:text-error-300 flex-1">
        <span className="font-semibold">{label}</span> überschritten um{" "}
        <span className="font-semibold">
          {formatEuro(ueberschreitungCents)}
        </span>
      </p>
    </div>
  );
};

BudgetWarning.displayName = "BudgetWarning";

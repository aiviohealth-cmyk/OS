"use client";

import type React from "react";
import type { EstimateItem, UnitType, Frequency } from "@/lib/api/kv";
import { formatCents } from "@/lib/api/kv";

interface EstimateItemRowProps {
  item: EstimateItem;
  editable?: boolean;
  onDelete?: (id: string) => void;
}

const unitLabels: Record<UnitType, string> = {
  stunde: "Std",
  einsatz: "Einsatz",
  monat: "Monat",
  einheit: "Einheit",
};

const frequencyLabels: Record<Frequency, string> = {
  daily: "täglich",
  weekly: "wöchentlich",
  as_needed: "bei Bedarf",
};

export const EstimateItemRow: React.FC<EstimateItemRowProps> = ({
  item,
  editable = false,
  onDelete,
}) => {
  return (
    <div className="flex items-start justify-between gap-3 py-3 border-b border-slate-100 dark:border-slate-700 last:border-0">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
          {item.description}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {item.unitsPerPeriod}× {frequencyLabels[item.frequency]} ·{" "}
          {unitLabels[item.unit]}
        </p>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
          {formatCents(item.priceCents)}
        </span>
        {editable && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-error-500 hover:text-error-700 dark:text-error-400 dark:hover:text-error-300"
            aria-label="Position entfernen"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
};

EstimateItemRow.displayName = "EstimateItemRow";

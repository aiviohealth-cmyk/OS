"use client";

import type React from "react";
import type { FrequenzEinheit } from "@/lib/api/leistungsplanung";
import { FREQUENZ_LABELS } from "@/lib/api/leistungsplanung";

interface FrequenzInputProps {
  frequenz: number;
  einheit: FrequenzEinheit;
  onFrequenzChange: (value: number) => void;
  onEinheitChange: (value: FrequenzEinheit) => void;
  disabled?: boolean;
}

const EINHEITEN: FrequenzEinheit[] = [
  "taeglich",
  "woechentlich",
  "monatlich",
  "pro_einsatz",
];

export const FrequenzInput: React.FC<FrequenzInputProps> = ({
  frequenz,
  einheit,
  onFrequenzChange,
  onEinheitChange,
  disabled = false,
}) => {
  return (
    <div className="flex items-center gap-2">
      <input
        type="number"
        min={1}
        max={99}
        value={frequenz}
        onChange={(e) =>
          onFrequenzChange(
            Math.max(1, Number.parseInt(e.target.value, 10) || 1),
          )
        }
        disabled={disabled}
        aria-label="Häufigkeit"
        className="
          min-h-touch w-16 rounded-md border border-slate-300 dark:border-slate-600
          bg-white dark:bg-slate-900 text-body text-slate-900 dark:text-slate-50
          px-3 py-2 text-center focus:outline-none focus:ring-2 focus:ring-primary-500
          disabled:opacity-50 disabled:cursor-not-allowed
        "
      />
      <span className="text-body text-slate-500">×</span>
      <select
        value={einheit}
        onChange={(e) => onEinheitChange(e.target.value as FrequenzEinheit)}
        disabled={disabled}
        aria-label="Frequenz-Einheit"
        className="
          min-h-touch flex-1 rounded-md border border-slate-300 dark:border-slate-600
          bg-white dark:bg-slate-900 text-body text-slate-900 dark:text-slate-50
          px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500
          disabled:opacity-50 disabled:cursor-not-allowed
        "
      >
        {EINHEITEN.map((e) => (
          <option key={e} value={e}>
            {FREQUENZ_LABELS[e]}
          </option>
        ))}
      </select>
    </div>
  );
};

FrequenzInput.displayName = "FrequenzInput";

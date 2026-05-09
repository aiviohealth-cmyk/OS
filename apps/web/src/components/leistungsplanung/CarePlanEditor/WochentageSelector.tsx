"use client";

import type React from "react";
import type { Wochentag } from "@/lib/api/leistungsplanung";
import { WOCHENTAG_LABELS } from "@/lib/api/leistungsplanung";

interface WochentageSelectorProps {
  value: Wochentag[];
  onChange: (days: Wochentag[]) => void;
  disabled?: boolean;
}

const ALL_DAYS: Wochentag[] = [1, 2, 3, 4, 5, 6, 7];

export const WochentageSelector: React.FC<WochentageSelectorProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const toggle = (day: Wochentag) => {
    if (disabled) return;
    const next = value.includes(day)
      ? value.filter((d) => d !== day)
      : [...value, day];
    onChange(next.sort((a, b) => a - b) as Wochentag[]);
  };

  return (
    <fieldset
      className="flex flex-wrap gap-1.5 border-0 p-0 m-0"
      aria-label="Wochentage auswählen"
    >
      {ALL_DAYS.map((day) => {
        const selected = value.includes(day);
        return (
          <button
            key={day}
            type="button"
            onClick={() => toggle(day)}
            disabled={disabled}
            aria-pressed={selected}
            className={`
              min-h-touch min-w-[44px] px-3 rounded-full text-body font-medium transition-colors
              focus-visible:outline-2 focus-visible:outline-primary-500
              disabled:opacity-50 disabled:cursor-not-allowed
              ${
                selected
                  ? "bg-primary-500 text-white dark:bg-primary-600"
                  : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
              }
            `}
          >
            {WOCHENTAG_LABELS[day]}
          </button>
        );
      })}
    </fieldset>
  );
};

WochentageSelector.displayName = "WochentageSelector";

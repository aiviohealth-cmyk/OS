import type React from "react";
import { useState } from "react";

export interface DateRangeValue {
  from: string;
  to: string;
}

interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (range: DateRangeValue) => void;
  disabled?: boolean;
}

function isoToday(): string {
  return new Date().toISOString().split("T")[0]!;
}

function isoWeekBounds(offset = 0): DateRangeValue {
  const now = new Date();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7) + offset * 7);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    from: monday.toISOString().split("T")[0]!,
    to: sunday.toISOString().split("T")[0]!,
  };
}

const PRESETS: { label: string; getValue: () => DateRangeValue }[] = [
  {
    label: "Heute",
    getValue: () => {
      const t = isoToday();
      return { from: t, to: t };
    },
  },
  { label: "Diese Woche", getValue: () => isoWeekBounds(0) },
  { label: "Letzte Woche", getValue: () => isoWeekBounds(-1) },
];

function formatIso(iso: string): string {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("de-DE");
}

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const displayValue = () => {
    if (!value.from && !value.to) return "Datumsbereich wählen";
    if (value.from === value.to) return formatIso(value.from);
    return `${formatIso(value.from)} – ${formatIso(value.to)}`;
  };

  return (
    <div className="relative inline-block">
      <button
        type="button"
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm ${
          disabled
            ? "cursor-not-allowed bg-gray-50 text-gray-400 border-gray-200"
            : "bg-white dark:bg-slate-800 text-gray-700 dark:text-slate-200 border-slate-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-700"
        }`}
        onClick={() => {
          if (!disabled) setIsOpen((o) => !o);
        }}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <svg
          aria-hidden={true}
          className="h-4 w-4 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
          />
        </svg>
        <span>{displayValue()}</span>
        <svg
          aria-hidden={true}
          className="h-4 w-4 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {isOpen && !disabled && (
        // biome-ignore lint/a11y/useSemanticElements: popover calendar is not a modal dialog
        <div
          role="dialog"
          aria-label="Datumsbereich wählen"
          className="absolute left-0 top-full mt-1 z-50 w-72 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-3 shadow-lg"
        >
          {/* Presets */}
          <div className="flex gap-1.5 mb-3">
            {PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className="flex-1 rounded border border-slate-200 dark:border-slate-600 px-2 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
                onClick={() => {
                  onChange(preset.getValue());
                  setIsOpen(false);
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Manual inputs */}
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label
                htmlFor="drp-from"
                className="block text-xs font-medium text-gray-600 dark:text-slate-400 mb-1"
              >
                Von
              </label>
              <input
                id="drp-from"
                type="date"
                value={value.from}
                max={value.to || undefined}
                onChange={(e) => onChange({ ...value, from: e.target.value })}
                className="block w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="drp-to"
                className="block text-xs font-medium text-gray-600 dark:text-slate-400 mb-1"
              >
                Bis
              </label>
              <input
                id="drp-to"
                type="date"
                value={value.to}
                min={value.from || undefined}
                onChange={(e) => onChange({ ...value, to: e.target.value })}
                className="block w-full rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-2 py-1 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <button
            type="button"
            className="w-full rounded bg-primary-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
            onClick={() => setIsOpen(false)}
          >
            Fertig
          </button>
        </div>
      )}
    </div>
  );
};

export default DateRangePicker;

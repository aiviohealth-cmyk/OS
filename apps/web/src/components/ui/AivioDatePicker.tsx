import { format } from "date-fns";
import { de } from "date-fns/locale";
import { useEffect, useState } from "react";
import { DayPicker } from "react-day-picker";

interface AivioDatePickerProps {
  value?: Date | null | undefined;
  onChange?: (date: Date | null | undefined) => void;
  placeholder?: string;
  label?: string;
  error?: string;
}

export function AivioDatePicker({
  value,
  onChange,
  placeholder = "TT.MM.JJJJ",
  label,
  error,
}: AivioDatePickerProps) {
  const [isClient, setIsClient] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (value) {
      setInputValue(format(value, "dd.MM.yyyy"));
    } else {
      setInputValue("");
    }
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    // Parse date in format dd.mm.yyyy
    const parts = newValue.split(".");
    if (parts.length === 3) {
      const [dayStr, monthStr, yearStr] = parts;
      if (dayStr && monthStr && yearStr) {
        const day = Number.parseInt(dayStr, 10);
        const month = Number.parseInt(monthStr, 10) - 1;
        const year = Number.parseInt(yearStr, 10);

        if (
          !Number.isNaN(day) &&
          !Number.isNaN(month) &&
          !Number.isNaN(year) &&
          day >= 1 &&
          day <= 31 &&
          month >= 0 &&
          month <= 11 &&
          year >= 1900 &&
          year <= 2100
        ) {
          const date = new Date(year, month, day);
          if (date.getDate() === day && date.getMonth() === month) {
            onChange?.(date);
            return;
          }
        }
      }
    }
    onChange?.(null);
  };

  const handleSelect = (date: Date | undefined) => {
    onChange?.(date || null);
    setIsOpen(false);
  };

  const today = new Date();

  // Custom class names for react-day-picker v9
  const classNames = {
    root: "rdp-root",
    month: "rdp-month",
    month_caption: "rdp-month_caption",
    weekdays: "rdp-weekdays",
    weekday: "rdp-weekday",
    week: "rdp-week",
    day: "rdp-day",
    day_button: "rdp-day_button",
    selected: "rdp-selected",
    today: "rdp-today",
    outside: "rdp-outside",
    disabled: "rdp-disabled",
    nav: "rdp-nav",
  };

  const inputId = label ? `datepicker-${label.replace(/\s+/g, "-")}` : "datepicker-input";

  if (!isClient) {
    return (
      <div className="relative">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-gray-700 mb-1">
            {label}
          </label>
        )}
        <div className="h-11 w-full bg-gray-100 animate-pulse rounded" />
      </div>
    );
  }

  return (
    <div className="relative">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className={`
            w-full px-4 py-2.5 min-h-[44px] border rounded-lg
            text-gray-900 placeholder-gray-500
            focus:outline-none focus:ring-2 focus:ring-offset-2
            transition-colors duration-200
            ${
              error
                ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                : "border-gray-300 focus:border-brand-ink focus:ring-brand-mist"
            }
          `}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-gray-400"
            aria-hidden="true"
          >
            <title>Kalender</title>
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </div>
      </div>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setIsOpen(false);
            }}
          />
          <div className="absolute z-50 mt-2 w-full sm:w-auto">
            <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-4">
              <DayPicker
                mode="single"
                selected={value || undefined}
                onSelect={handleSelect}
                locale={de}
                classNames={classNames}
              />
              <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => {
                    onChange?.(today);
                    setIsOpen(false);
                  }}
                  className="flex-1 px-4 py-2 text-sm font-medium text-brand-ink border border-brand-ink rounded-lg hover:bg-brand-mist transition-colors min-h-[44px]"
                >
                  Heute
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-brand-ink rounded-lg hover:bg-brand-slate transition-colors min-h-[44px]"
                >
                  Übernehmen
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {error && (
        <p id={`${inputId}-error`} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export default AivioDatePicker;

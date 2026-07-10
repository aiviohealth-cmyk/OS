import { format } from "date-fns";
import { de } from "date-fns/locale";
import { useEffect, useState } from "react";
import { DayPicker, type CustomComponents, type ChevronProps } from "react-day-picker";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import "@/styles/animations/slide-up.css";

export interface OraiDatePickerProps {
  value?: Date | null | undefined;
  onChange?: (date: Date | null | undefined) => void;
  placeholder?: string;
  label?: string;
  error?: string;
}

export function OraiDatePicker({
  value,
  onChange,
  placeholder = "TT.MM.JJJJ",
  label,
  error,
}: OraiDatePickerProps) {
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

  // Custom navigation with Lucide chevrons (Brand Guide Kap.06)
  const customComponents: Partial<CustomComponents> = {
    Chevron: ({ orientation }: ChevronProps) => {
      if (orientation === "left") {
        return <ChevronLeft className="h-5 w-5" />;
      }
      return <ChevronRight className="h-5 w-5" />;
    },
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
            focus:outline-none focus:ring-2 focus:ring-brand-ink focus:border-brand-ink
            transition-colors duration-200
${
  error
    ? "border-[var(--color-danger)] focus:border-[var(--color-danger)]"
    : "border-gray-300 focus:border-brand-ink"
}
          `}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <Calendar className="h-5 w-5 text-gray-400" aria-hidden="true" />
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
          <div className="fixed inset-x-0 bottom-0 z-50 w-full max-w-lg mx-auto sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-full sm:mt-2 sm:w-80 sm:max-w-none sm:mx-0 bg-white sm:rounded-lg shadow-lg border-t sm:border border-gray-200 p-4 sm:p-4 pb-safe-4 slide-up mt-2">
            <DayPicker
              mode="single"
              selected={value || undefined}
              onSelect={handleSelect}
              locale={de}
              classNames={classNames}
              components={customComponents}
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
        </>
      )}

      {error && (
        <p id={`${inputId}-error`} className="mt-1 text-sm text-[var(--color-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}

export default OraiDatePicker;

import { format } from "date-fns";
import { de } from "date-fns/locale";
import { useEffect, useState } from "react";
import { DayPicker, type CustomComponents, type ChevronProps } from "react-day-picker";
import { Calendar, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import "@/styles/animations/slide-up.css";

export interface OraiDateTimePickerProps {
  value?: Date | null | undefined;
  onChange?: (date: Date | null | undefined) => void;
  placeholder?: string;
  label?: string;
  error?: string;
}

export function OraiDateTimePicker({
  value,
  onChange,
  placeholder = "TT.MM.JJJJ HH:MM",
  label,
  error,
}: OraiDateTimePickerProps) {
  const [isClient, setIsClient] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState("");

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (value) {
      setInputValue(format(value, "dd.MM.yyyy HH:mm"));
    } else {
      setInputValue("");
    }
  }, [value]);

  const today = new Date();
  const defaultTime = "00:00";

  const parseDateTimeInput = (raw: string) => {
    const parts = raw.split(" ");
    const datePart = parts[0];
    const timePart = parts[1] || defaultTime;

    const dateSegments = datePart?.split(".") ?? [];
    if (dateSegments.length !== 3) return null;

    const [dayStr, monthStr, yearStr] = dateSegments;
    if (!dayStr || !monthStr || !yearStr) return null;

    const day = Number.parseInt(dayStr, 10);
    const month = Number.parseInt(monthStr, 10) - 1;
    const year = Number.parseInt(yearStr, 10);

    if (
      Number.isNaN(day) ||
      Number.isNaN(month) ||
      Number.isNaN(year) ||
      day < 1 ||
      day > 31 ||
      month < 0 ||
      month > 11 ||
      year < 1900 ||
      year > 2100
    ) {
      return null;
    }

    const date = new Date(year, month, day);
    if (date.getDate() !== day || date.getMonth() !== month) return null;

    const hm = timePart.split(":");
    if (hm.length === 2) {
      const hours = Number.parseInt(hm[0] ?? "0", 10);
      const minutes = Number.parseInt(hm[1] ?? "0", 10);
      if (
        !Number.isNaN(hours) &&
        !Number.isNaN(minutes) &&
        hours >= 0 &&
        hours <= 23 &&
        minutes >= 0 &&
        minutes <= 59
      ) {
        date.setHours(hours, minutes, 0, 0);
      }
    }

    return date;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    const parsed = parseDateTimeInput(newValue);
    onChange?.(parsed ?? null);
  };

  const handleSelect = (date: Date | undefined) => {
    if (!date) {
      onChange?.(null);
      setIsOpen(false);
      return;
    }
    const cloned = new Date(date);
    if (value) {
      cloned.setHours(value.getHours(), value.getMinutes(), 0, 0);
    }
    onChange?.(cloned);
    setIsOpen(false);
  };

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

  const customComponents: Partial<CustomComponents> = {
    Chevron: ({ orientation }: ChevronProps) => {
      if (orientation === "left") {
        return <ChevronLeft className="h-5 w-5" />;
      }
      return <ChevronRight className="h-5 w-5" />;
    },
  };

  const handleTimeChange = (field: "hours" | "minutes", val: string) => {
    const num = Number.parseInt(val, 10);
    if (Number.isNaN(num)) return;
    const base = value ? new Date(value) : new Date();
    if (field === "hours") base.setHours(Math.min(23, Math.max(0, num)));
    else base.setMinutes(Math.min(59, Math.max(0, num)));
    onChange?.(base);
  };

  const hours = value
    ? value.getHours().toString().padStart(2, "0")
    : today.getHours().toString().padStart(2, "0");
  const minutes = value
    ? value.getMinutes().toString().padStart(2, "0")
    : today.getMinutes().toString().padStart(2, "0");

  const inputId = label ? `datetimepicker-${label.replace(/\s+/g, "-")}` : "datetimepicker-input";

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
             focus:outline-none focus:outline-2 focus:outline-brand-ink focus:outline-offset-2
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
          <Clock className="h-5 w-5 text-gray-400" aria-hidden="true" />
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
          <div className="fixed inset-x-0 bottom-0 z-50 w-full max-w-lg mx-auto sm:static sm:block sm:w-full sm:max-w-xs sm:mx-auto bg-white sm:rounded-lg shadow-lg border-t sm:border border-gray-200 p-4 sm:p-4 pb-safe-4 slide-up sm:slide-up-none mt-2">
            <DayPicker
              mode="single"
              selected={value || undefined}
              onSelect={handleSelect}
              locale={de}
              classNames={classNames}
              components={customComponents}
            />
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-medium text-gray-500" id="time-picker-label">
                  Uhrzeit
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={hours}
                    onChange={(e) => handleTimeChange("hours", e.target.value)}
                    className="w-16 px-2 py-1.5 border border-gray-300 rounded text-center text-sm focus:outline-none focus:ring-2 focus:ring-brand-ink min-h-[44px]"
                    aria-labelledby="time-picker-label"
                    aria-label="Stunden"
                  />
                  <span className="text-gray-500 text-lg font-medium">:</span>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    value={minutes}
                    onChange={(e) => handleTimeChange("minutes", e.target.value)}
                    className="w-16 px-2 py-1.5 border border-gray-300 rounded text-center text-sm focus:outline-none focus:ring-2 focus:ring-brand-ink min-h-[44px]"
                    aria-labelledby="time-picker-label"
                    aria-label="Minuten"
                  />
                </div>
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  onChange?.(now);
                  setIsOpen(false);
                }}
                className="flex-1 px-4 py-2 text-sm font-medium text-brand-ink border border-brand-ink rounded-lg hover:bg-brand-mist transition-colors min-h-[44px]"
              >
                Jetzt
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

export default OraiDateTimePicker;

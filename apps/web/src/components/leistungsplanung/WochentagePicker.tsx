"use client";

interface WochentagePickerProps {
  value: number[];
  onChange: (days: number[]) => void;
  disabled?: boolean;
}

const WEEKDAYS = [
  { label: "Mo", value: 1 },
  { label: "Di", value: 2 },
  { label: "Mi", value: 3 },
  { label: "Do", value: 4 },
  { label: "Fr", value: 5 },
  { label: "Sa", value: 6 },
  { label: "So", value: 0 },
];

export function WochentagePicker({
  value = [],
  onChange,
  disabled = false,
}: WochentagePickerProps) {
  const toggleDay = (dayValue: number) => {
    if (value.includes(dayValue)) {
      onChange(value.filter((d) => d !== dayValue));
    } else {
      onChange([...value, dayValue].sort());
    }
  };

  return (
    <div className="flex gap-1">
      {WEEKDAYS.map(({ label, value: dayValue }) => {
        const isSelected = value.includes(dayValue);
        return (
          <button
            key={dayValue}
            type="button"
            onClick={() => toggleDay(dayValue)}
            disabled={disabled}
            className={[
              "flex-1 py-1.5 text-sm font-medium rounded-md transition-colors border",
              isSelected
                ? "bg-[var(--brand-ink)] border-[var(--brand-ink)] text-white"
                : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50",
              disabled && "opacity-50 cursor-not-allowed",
            ].join(" ")}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

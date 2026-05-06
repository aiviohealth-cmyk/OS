import { useState } from "react";

interface DateRangePickerProps {
  value: { from: string; to: string };
  onChange: (range: { from: string; to: string }) => void;
}

const DateRangePicker = ({ value, onChange }: DateRangePickerProps) => {
  const today = new Date().toISOString().split("T")[0]!;
  const thisWeekStart = new Date();
  thisWeekStart.setDate(thisWeekStart.getDate() - thisWeekStart.getDay());
  const thisWeekEnd = new Date(thisWeekStart);
  thisWeekEnd.setDate(thisWeekEnd.getDate() + 6);
  const lastWeekStart = new Date(thisWeekStart);
  lastWeekStart.setDate(lastWeekStart.getDate() - 7);
  const lastWeekEnd = new Date(thisWeekEnd);
  lastWeekEnd.setDate(lastWeekEnd.getDate() - 7);

  const presets = [
    { label: "Heute", range: { from: today, to: today } },
    {
      label: "Diese Woche",
      range: {
        from: thisWeekStart.toISOString().split("T")[0]!,
        to: thisWeekEnd.toISOString().split("T")[0]!,
      },
    },
    {
      label: "Letzte Woche",
      range: {
        from: lastWeekStart.toISOString().split("T")[0]!,
        to: lastWeekEnd.toISOString().split("T")[0]!,
      },
    },
  ];

  return (
    <div className="flex items-center space-x-2">
      <div className="flex space-x-1">
        {presets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onChange(preset.range)}
            className={`px-3 py-1 text-sm rounded-md transition-colors duration-200
              ${
                value.from === preset.range.from && value.to === preset.range.to
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
};

export default DateRangePicker;

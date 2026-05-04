"use client";

import type React from "react";

interface ZeitfensterPickerProps {
  von: string;
  bis: string;
  onVonChange: (value: string) => void;
  onBisChange: (value: string) => void;
  disabled?: boolean;
}

export const ZeitfensterPicker: React.FC<ZeitfensterPickerProps> = ({
  von,
  bis,
  onVonChange,
  onBisChange,
  disabled = false,
}) => {
  return (
    <div className="flex items-center gap-2">
      <div className="flex flex-col gap-0.5 flex-1">
        <label
          htmlFor="zeitfenster-von"
          className="text-caption text-slate-500 dark:text-slate-400"
        >
          Von
        </label>
        <input
          id="zeitfenster-von"
          type="time"
          value={von}
          onChange={(e) => onVonChange(e.target.value)}
          disabled={disabled}
          className="
            min-h-touch w-full rounded-md border border-slate-300 dark:border-slate-600
            bg-white dark:bg-slate-900 text-body text-slate-900 dark:text-slate-50
            px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500
            disabled:opacity-50 disabled:cursor-not-allowed
          "
        />
      </div>
      <span className="text-slate-400 mt-5">–</span>
      <div className="flex flex-col gap-0.5 flex-1">
        <label
          htmlFor="zeitfenster-bis"
          className="text-caption text-slate-500 dark:text-slate-400"
        >
          Bis
        </label>
        <input
          id="zeitfenster-bis"
          type="time"
          value={bis}
          onChange={(e) => onBisChange(e.target.value)}
          disabled={disabled}
          className="
            min-h-touch w-full rounded-md border border-slate-300 dark:border-slate-600
            bg-white dark:bg-slate-900 text-body text-slate-900 dark:text-slate-50
            px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500
            disabled:opacity-50 disabled:cursor-not-allowed
          "
        />
      </div>
    </div>
  );
};

ZeitfensterPicker.displayName = "ZeitfensterPicker";

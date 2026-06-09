"use client";

import type { ReactNode } from "react";

interface SegmentedControlOption {
  value: string;
  label: string;
  icon?: ReactNode;
}

interface SegmentedControlProps {
  options: SegmentedControlOption[];
  value: string;
  onChange: (value: string) => void;
  "aria-label"?: string;
  className?: string;
}

export function SegmentedControl({
  options,
  value,
  onChange,
  "aria-label": ariaLabel,
  className = "",
}: SegmentedControlProps) {
  const groupName = `segmented-${ariaLabel?.replace(/\s+/g, "-").toLowerCase() ?? "control"}`;

  return (
    <fieldset
      className={`inline-flex rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 p-0.5 gap-0.5 ${className ?? ""}`}
    >
      {ariaLabel && <legend className="sr-only">{ariaLabel}</legend>}
      {options.map((opt) => {
        const isActive = opt.value === value;
        const inputId = `${groupName}-${opt.value}`;
        return (
          <label
            key={opt.value}
            htmlFor={inputId}
            className={[
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm font-medium transition-colors cursor-pointer",
              isActive
                ? "bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 shadow-sm"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200",
            ].join(" ")}
          >
            <input
              type="radio"
              id={inputId}
              name={groupName}
              value={opt.value}
              checked={isActive}
              onChange={() => onChange(opt.value)}
              className="sr-only"
            />
            {opt.icon}
            <span>{opt.label}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

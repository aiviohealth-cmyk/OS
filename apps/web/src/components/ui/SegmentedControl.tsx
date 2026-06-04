"use client";

import React from "react";

export interface SegmentedControlOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
}

export interface SegmentedControlProps {
  options: SegmentedControlOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  "aria-label"?: string;
}

export const SegmentedControl = React.forwardRef<HTMLDivElement, SegmentedControlProps>(
  ({ options, value, onChange, className = "", "aria-label": ariaLabel, ...props }, ref) => {
    return (
      <div
        ref={ref}
        role="tablist"
        aria-label={ariaLabel}
        className={`inline-flex items-center gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg ${className}`}
        {...props}
      >
        {options.map((option) => {
          const isActive = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={option.label}
              onClick={() => onChange(option.value)}
              className={`
                px-3 py-1.5 text-sm font-medium rounded-md transition-all
                min-h-[36px] min-w-[44px]
                focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-ink
                ${
                  isActive
                    ? "bg-white dark:bg-gray-700 text-brand-ink dark:text-white shadow-sm"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }
              `}
            >
              <span className="inline-flex items-center gap-1.5">
                {option.icon && <span className="w-4 h-4">{option.icon}</span>}
                {option.label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }
);

SegmentedControl.displayName = "SegmentedControl";

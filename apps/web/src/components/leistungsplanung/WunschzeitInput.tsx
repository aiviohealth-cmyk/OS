"use client";

import { useState, useEffect } from "react";

export interface WunschzeitInputProps {
  value: string;
  onChange: (value: string) => void;
  isFlex: boolean;
  onFlexToggle: () => void;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export function WunschzeitInput({
  value,
  onChange,
  isFlex,
  onFlexToggle,
  placeholder = "z.B. 08:00-10:00",
  label,
  disabled = false,
  className = "",
}: WunschzeitInputProps) {
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const inputId = `wunschzeit-${label?.replace(/\s+/g, "-") ?? "input"}`;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    onChange(newValue);
  };

  const handleBlur = () => {
    if (localValue !== value) {
      onChange(localValue);
    }
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-gray-700 flex-shrink-0">
          {label}
        </label>
      )}
      <div className="flex items-center gap-2 flex-1">
        <input
          type="text"
          id={inputId}
          value={isFlex ? "" : localValue}
          onChange={handleChange}
          onBlur={handleBlur}
          placeholder={placeholder}
          disabled={disabled || isFlex}
          className={`flex-1 min-w-[120px] px-3 py-2 text-sm border rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 ${
            disabled || isFlex
              ? "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed"
              : "bg-white text-gray-900 border-gray-300 focus:border-brand-ink"
          }`}
          aria-disabled={disabled || isFlex}
        />
        <button
          type="button"
          onClick={onFlexToggle}
          className={`flex-shrink-0 px-3 py-2 text-xs font-medium rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 min-h-[44px] flex items-center ${
            isFlex
              ? "bg-brand-ink text-white hover:bg-brand-slate"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
          aria-pressed={isFlex}
          aria-label={isFlex ? "Flexibel aktiv" : "Fixiert aktivieren"}
        >
          {isFlex ? "Flex" : "Fix"}
        </button>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useId } from "react";

export type WunschzeitTyp = "flex" | "fix";

export interface WunschzeitInputProps {
  value: string;
  wunschzeitTyp: WunschzeitTyp;
  onChange: (value: string) => void;
  onTypChange: (typ: WunschzeitTyp) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function WunschzeitInput({
  value,
  wunschzeitTyp,
  onChange,
  onTypChange,
  disabled = false,
  placeholder = "08:00",
}: WunschzeitInputProps) {
  const timeInputId = useId();
  const isFix = wunschzeitTyp === "fix";

  const handleToggleTyp = useCallback(() => {
    onTypChange(isFix ? "flex" : "fix");
  }, [isFix, onTypChange]);

  const toggleLabel = isFix ? "Fix" : "Flex";
  const toggleAriaLabel = isFix ? "Auf Flex wechseln" : "Auf Fix setzen";

  return (
    <fieldset className="inline-flex items-center gap-1.5" aria-label="Wunschzeit Eingabe">
      <label htmlFor={timeInputId} className="sr-only">
        Wunschzeit
      </label>
      <input
        id={timeInputId}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
        className="h-[44px] w-[80px] rounded-md border px-2.5 text-sm transition-colors
          border-[var(--form-border)]
          bg-[var(--form-bg)]
          text-[var(--form-text)]
          placeholder:text-[var(--form-placeholder)]
          focus:outline-none focus:ring-2 focus:ring-[var(--form-ring)] focus:border-[var(--form-border-focus)]
          disabled:opacity-50 disabled:cursor-not-allowed"
      />
      <button
        type="button"
        onClick={handleToggleTyp}
        disabled={disabled}
        aria-label={toggleAriaLabel}
        aria-pressed={isFix}
        title={isFix ? "Fixzeit — wird in Tourenplanung priorisiert" : "Flexzeit — keine Fixierung"}
        className={`h-[44px] min-w-[56px] rounded-full px-3 text-xs font-semibold transition-all
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--form-ring)] focus-visible:ring-offset-1
          disabled:opacity-50 disabled:cursor-not-allowed
          ${
            isFix
              ? "bg-orange-50 text-orange-800 border border-orange-200 hover:bg-orange-100"
              : "bg-gray-100 text-[var(--text-secondary)] border border-gray-200 hover:bg-gray-200"
          }`}
      >
        {toggleLabel}
      </button>
      {isFix && (
        <svg
          className="h-[20px] w-[20px] text-orange-600 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20 10 10 0 000-20z"
          />
        </svg>
      )}
    </fieldset>
  );
}

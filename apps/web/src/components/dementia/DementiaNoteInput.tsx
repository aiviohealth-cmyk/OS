"use client";

import { useState } from "react";

interface DementiaNoteInputProps {
  value?: string;
  onChange: (note: string) => void;
  onSave?: (note: string) => void;
  placeholder?: string;
}

export function DementiaNoteInput({
  value = "",
  onChange,
  onSave,
  placeholder = "Besondere Vorkommnisse, Stimmung, Verhalten...",
}: DementiaNoteInputProps) {
  const [localValue, setLocalValue] = useState(value);
  const [isFocused, setIsFocused] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    onChange(newValue);
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (onSave && localValue !== value) {
      onSave(localValue);
    }
  };

  return (
    <div className="space-y-1">
      <label htmlFor="dementia-note" className="text-xs font-semibold text-gray-600 block">
        Demenz-Notiz
      </label>
      <textarea
        id="dementia-note"
        value={localValue}
        onChange={handleChange}
        onFocus={() => setIsFocused(true)}
        onBlur={handleBlur}
        placeholder={placeholder}
        rows={isFocused ? 4 : 2}
        className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-[var(--color-info)] focus:border-[var(--brand-ink)] transition-all ${
          isFocused ? "border-[var(--brand-ink)]" : "border-gray-300"
        }`}
      />
      {isFocused && (
        <p className="text-xs text-gray-500">
          Besonderheiten im Verhalten, Stimmung oder Special Needs notieren
        </p>
      )}
    </div>
  );
}

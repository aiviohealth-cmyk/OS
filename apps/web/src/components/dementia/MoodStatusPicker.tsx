"use client";

import { useState } from "react";
import { MOOD_STATUS_OPTIONS, type MoodStatus as MoodStatusType } from "@/types/dementia";

interface MoodStatusPickerProps {
  value?: string;
  onChange: (code: string) => void;
  compact?: boolean;
}

export function MoodStatusPicker({ value, onChange, compact = false }: MoodStatusPickerProps) {
  const [selected, setSelected] = useState<string | undefined>(value);

  const handleChange = (code: string) => {
    setSelected(code);
    onChange(code);
  };

  if (compact) {
    return (
      <div className="inline-flex flex-wrap gap-1">
        {MOOD_STATUS_OPTIONS.map((mood) => (
          <button
            key={mood.id}
            type="button"
            onClick={() => handleChange(mood.code)}
            className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
              selected === mood.code ? mood.color : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
            aria-pressed={selected === mood.code}
          >
            {mood.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
      {MOOD_STATUS_OPTIONS.map((mood) => (
        <button
          key={mood.id}
          type="button"
          onClick={() => handleChange(mood.code)}
          className={`p-3 rounded-lg text-sm font-medium transition-all border-2 ${
            selected === mood.code
              ? `${mood.color} border-current`
              : "bg-white border-gray-200 text-gray-700 hover:border-gray-300"
          }`}
          aria-pressed={selected === mood.code}
        >
          {mood.label}
        </button>
      ))}
    </div>
  );
}

interface MoodStatusDisplayProps {
  code: string;
  showLabel?: boolean;
}

export function MoodStatusDisplay({ code, showLabel = true }: MoodStatusDisplayProps) {
  const mood = MOOD_STATUS_OPTIONS.find((m) => m.code === code);
  if (!mood) return null;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${mood.color}`}
    >
      {showLabel ? mood.label : null}
    </span>
  );
}

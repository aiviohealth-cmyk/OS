"use client";

import { LANGUAGES } from "@/components/nutzerverwaltung/EditUserModal";
import { useEffect, useRef, useState } from "react";

interface LanguageMultiSelectProps {
  value: string[];
  onChange: (values: string[]) => void;
}

export function LanguageMultiSelect({ value, onChange }: LanguageMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleLanguage = (langValue: string) => {
    if (value.includes(langValue)) {
      onChange(value.filter((l) => l !== langValue));
    } else {
      onChange([...value, langValue]);
    }
  };

  const selectedLabels = value.map((v) => LANGUAGES.find((l) => l.value === v)?.label || v);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-sm text-left focus:outline-none focus:ring-2 focus:ring-[var(--color-info)] flex items-center justify-between"
        aria-expanded={isOpen}
      >
        <span className="truncate">
          {selectedLabels.length > 0 ? selectedLabels.join(", ") : "Bitte wählen"}
        </span>
        <ChevronDownIcon
          className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {LANGUAGES.map((lang) => (
            <label
              key={lang.value}
              className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={value.includes(lang.value)}
                onChange={() => toggleLanguage(lang.value)}
                className="w-4 h-4 text-[var(--brand-ink)] border-gray-300 rounded focus:ring-[var(--color-info)]"
              />
              <span className="text-sm text-gray-700">{lang.label}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

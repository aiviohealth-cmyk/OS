"use client";

import { useDensity } from "@/contexts/DensityContext";
import { ChevronDown } from "lucide-react";
import { useState, useRef, useEffect } from "react";

const DENSITY_OPTIONS = [
  { id: "compact", label: "Kompakt" },
  { id: "comfortable", label: "Komfortabel" },
  { id: "spacious", label: "Geräumig" },
] as const;

export function DensityToggle() {
  const { density, setDensity, isMobile } = useDensity();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  if (isMobile) {
    return null;
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Ansichts-Dichte ändern"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="h-9 px-3 rounded-lg bg-gray-100 dark:bg-[var(--surface-sunken)] border border-gray-200 dark:border-[var(--surface-overlay)] text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-[var(--surface-base)] transition-colors flex items-center gap-2"
      >
        <span>{DENSITY_OPTIONS.find((o) => o.id === density)?.label ?? density}</span>
        <ChevronDown className="w-4 h-4" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-48 bg-white dark:bg-[var(--surface-raised)] rounded-xl border border-gray-200 dark:border-[var(--surface-overlay)] shadow-lg py-1 z-50"
        >
          {DENSITY_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="menuitem"
              onClick={() => {
                setDensity(option.id as typeof density);
                setIsOpen(false);
              }}
              className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                density === option.id
                  ? "bg-gray-100 dark:bg-[var(--surface-overlay)] text-brand-ink font-semibold"
                  : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)]"
              }`}
              aria-checked={density === option.id}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

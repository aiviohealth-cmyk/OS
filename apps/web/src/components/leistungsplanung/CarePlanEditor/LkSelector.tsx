"use client";

import type React from "react";
import { useState, useRef, useEffect } from "react";
import type { LeistungskomplexItem } from "@/lib/api/leistungsplanung";

interface LkSelectorProps {
  value: string | null;
  onChange: (lkId: string, lk: LeistungskomplexItem) => void;
  items: LeistungskomplexItem[];
  disabled?: boolean;
  placeholder?: string;
}

export const LkSelector: React.FC<LkSelectorProps> = ({
  value,
  onChange,
  items,
  disabled = false,
  placeholder = "Leistungskomplex suchen...",
}) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = items.find((i) => i.id === value);

  const filtered = query.trim()
    ? items.filter(
        (i) =>
          i.lkNumber.toLowerCase().includes(query.toLowerCase()) ||
          i.bezeichnung.toLowerCase().includes(query.toLowerCase()),
      )
    : items;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (open) {
      searchInputRef.current?.focus();
    }
  }, [open]);

  const handleSelect = (item: LeistungskomplexItem) => {
    onChange(item.id, item);
    setQuery("");
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => !disabled && setOpen(!open)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="
          min-h-touch w-full flex items-center justify-between gap-2
          rounded-md border border-slate-300 dark:border-slate-600
          bg-white dark:bg-slate-900 text-body px-3 py-2
          focus:outline-none focus:ring-2 focus:ring-primary-500
          disabled:opacity-50 disabled:cursor-not-allowed text-left
        "
      >
        {selected ? (
          <span className="text-slate-900 dark:text-slate-50 truncate">
            <span className="font-medium">{selected.lkNumber}</span> –{" "}
            {selected.bezeichnung}
          </span>
        ) : (
          <span className="text-slate-400">{placeholder}</span>
        )}
        <span className="text-slate-400 text-xs shrink-0">▾</span>
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg max-h-64 flex flex-col">
          <div className="p-2 border-b border-slate-100 dark:border-slate-800">
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Suchen..."
              aria-label="Leistungskomplex suchen"
              className="
                w-full rounded-md border border-slate-200 dark:border-slate-700
                bg-white dark:bg-slate-800 text-body text-slate-900 dark:text-slate-50
                px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500
              "
            />
          </div>
          <ul aria-label="Leistungskomplexe" className="overflow-y-auto flex-1">
            {filtered.length === 0 ? (
              <li className="px-3 py-3 text-body text-slate-400 text-center">
                Keine Ergebnisse
              </li>
            ) : (
              filtered.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={item.id === value}
                    onClick={() => handleSelect(item)}
                    className={`
                      w-full text-left px-3 py-2.5 min-h-touch flex flex-col
                      hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors
                      ${item.id === value ? "bg-primary-50 dark:bg-primary-900/20" : ""}
                    `}
                  >
                    <span className="font-medium text-body text-slate-900 dark:text-slate-50">
                      {item.lkNumber}
                    </span>
                    <span className="text-caption text-slate-500 dark:text-slate-400">
                      {item.bezeichnung}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

LkSelector.displayName = "LkSelector";

"use client";

import diagnosesData from "@/lib/icd10-diagnosen.json";
import { useEffect, useId, useMemo, useRef, useState } from "react";

interface Icd10Entry {
  code: string;
  name: string;
}

interface Props {
  value: Icd10Entry[];
  onChange: (entries: Icd10Entry[]) => void;
  placeholder?: string;
  inputClass?: string;
  inputId?: string;
}

export function Icd10Combobox({
  value,
  onChange,
  placeholder = "Diagnose suchen...",
  inputClass,
  inputId,
}: Props) {
  const [search, setSearch] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const filtered = useMemo(() => {
    if (!search) return [];
    const searchLower = search.toLowerCase();
    return diagnosesData
      .filter(
        (entry) =>
          entry.code.toLowerCase().includes(searchLower) ||
          entry.name.toLowerCase().includes(searchLower)
      )
      .slice(0, 10);
  }, [search]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleSelect = (entry: Icd10Entry) => {
    if (!value.some((v) => v.code === entry.code)) {
      onChange([...value, entry]);
    }
    setSearch("");
    setIsOpen(false);
  };

  const handleRemove = (codeToRemove: string) => {
    onChange(value.filter((v) => v.code !== codeToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      const entry = filtered[activeIndex];
      if (entry) {
        handleSelect(entry);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative z-50">
      <div className="relative">
        <input
          id={inputId}
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          className={inputClass}
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-controls={listboxId}
        />
        {isOpen && (
          <div
            id={listboxId}
            className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-96 overflow-y-auto"
            role="listbox"
            tabIndex={-1}
          >
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-sm text-gray-400">Keine Diagnose gefunden</div>
            ) : (
              filtered.map((entry, i) => (
                <div
                  key={entry.code}
                  role="option"
                  aria-selected={i === activeIndex}
                  tabIndex={-1}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(entry);
                  }}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`px-3 py-2.5 cursor-pointer text-sm select-none ${
                    i === activeIndex
                      ? "bg-[var(--brand-mist)] text-[var(--brand-slate)]"
                      : "text-gray-800 hover:bg-gray-50"
                  }`}
                >
                  <span className="font-medium">{entry.code}</span>
                  <span className="ml-2 text-gray-600">{entry.name}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.map((entry) => (
            <span
              key={entry.code}
              className="inline-flex flex-col items-start min-w-[120px] max-w-[200px] px-2.5 py-1.5 rounded-lg text-xs font-medium bg-gray-100 text-[var(--brand-slate)]"
              title={`${entry.code}: ${entry.name}`}
            >
              <span className="font-semibold text-[0.875rem] text-[var(--brand-ink)]">
                {entry.code}
              </span>
              <span className="text-[0.75rem] text-gray-600 line-clamp-2">{entry.name}</span>
              <button
                type="button"
                onClick={() => handleRemove(entry.code)}
                className="self-end mt-0.5 text-[var(--brand-ink)] hover:text-[var(--brand-slate)]"
                aria-label={`${entry.code} entfernen`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

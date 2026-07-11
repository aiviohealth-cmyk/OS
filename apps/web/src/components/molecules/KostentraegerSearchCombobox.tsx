"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface GkvDirectoryEntry {
  id: string;
  name: string;
  shortName: string | null;
  ikNummer: string | null;
  type: string | null;
  active: boolean;
}

interface Props {
  value: string;
  inputClass?: string;
  placeholder?: string;
  onChange: (value: string) => void;
  onSelect: (name: string, id: string, ikNummer?: string | null) => void;
}

export function KostentraegerSearchCombobox({
  value,
  inputClass,
  placeholder = "Kostenträger suchen...",
  onChange,
  onSelect,
}: Props) {
  const [results, setResults] = useState<GkvDirectoryEntry[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const search = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    setIsLoading(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("auth-token") : null;
      const res = await fetch(
        `${API_BASE}/api/v1/gkv-directory/search?q=${encodeURIComponent(q)}&limit=8`,
        {
          credentials: "include",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      if (!res.ok) throw new Error();
      const data = await res.json();
      setResults((data.results as GkvDirectoryEntry[]) ?? []);
      setIsOpen(true);
      setActiveIndex(-1);
    } catch {
      setResults([]);
      setIsOpen(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(value), 250);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [value, search]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  function handleSelect(entry: GkvDirectoryEntry) {
    const token = typeof window !== "undefined" ? localStorage.getItem("auth-token") : null;
    fetch(`${API_BASE}/api/v1/kostentraeger/from-gkv`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ gkvDirectoryId: entry.id }),
    })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then((data) => {
        if (data.data?.id) {
          onSelect(entry.name, data.data.id, entry.ikNummer);
        } else {
          onSelect(entry.name, "", entry.ikNummer);
        }
      })
      .catch(() => {
        onSelect(entry.name, "", entry.ikNummer);
      });
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!isOpen) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      const entry = results[activeIndex];
      if (entry) {
        handleSelect(entry);
        setIsOpen(false);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (results.length > 0) setIsOpen(true);
          }}
          placeholder={placeholder}
          className={inputClass}
          autoComplete="off"
          role="combobox"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-haspopup="listbox"
          aria-controls={listboxId}
        />
        {isLoading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
            <svg
              className="w-4 h-4 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
              />
            </svg>
          </span>
        )}
      </div>
      {isOpen && (
        <div
          id={listboxId}
          className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-64 overflow-y-auto"
          // biome-ignore lint/a11y/useSemanticElements: custom async combobox — <select> cannot support debounced fetch + custom rendering
          role="listbox"
          tabIndex={-1}
        >
          {results.length === 0 ? (
            <div className="px-3 py-3 text-sm text-gray-400">Kein Kostenträger gefunden</div>
          ) : (
            results.map((entry, i) => (
              <div
                key={entry.id}
                // biome-ignore lint/a11y/useSemanticElements: combobox option — <option> cannot receive onMouseDown/onMouseEnter handlers
                role="option"
                aria-selected={i === activeIndex}
                tabIndex={-1}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(entry);
                  setIsOpen(false);
                }}
                onMouseEnter={() => setActiveIndex(i)}
                className={`px-3 py-2.5 cursor-pointer text-sm select-none ${
                  i === activeIndex
                    ? "bg-[var(--brand-mist)] text-[var(--brand-slate)]"
                    : "text-gray-800 hover:bg-gray-50"
                }`}
              >
                <span className="font-medium">{entry.name}</span>
                {entry.ikNummer && (
                  <span className="inline-flex items-center ml-2 px-1.5 py-0.5 rounded bg-gray-100 text-xs text-gray-600 font-medium">
                    IK: {entry.ikNummer}
                  </span>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

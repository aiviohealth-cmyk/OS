"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface AddressResult {
  displayName: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  lat?: number;
  lon?: number;
}

interface Props {
  value: string;
  inputId?: string;
  inputClass?: string;
  placeholder?: string;
  onChange: (value: string) => void;
  onSelect: (
    address: Pick<AddressResult, "street" | "houseNumber" | "postalCode" | "city"> & {
      lat?: number;
      lon?: number;
    }
  ) => void;
}

export function AddressAutocomplete({
  value,
  inputId,
  inputClass,
  placeholder = "Musterstraße",
  onChange,
  onSelect,
}: Props) {
  const [results, setResults] = useState<AddressResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isFocusedRef = useRef(false);
  const justSelectedRef = useRef(false);
  const listboxId = useId();

  const search = useCallback(async (q: string) => {
    if (q.length < 5) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    setIsLoading(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("auth-token") : null;
      const res = await fetch(
        `${API_BASE}/api/v1/address/autocomplete?q=${encodeURIComponent(q)}&countrycodes=de&limit=5`,
        {
          credentials: "include",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      if (!res.ok) throw new Error();
      const data = await res.json();
      const items: AddressResult[] =
        (data.results as Array<AddressResult & { lat?: number; lon?: number }>)
          ?.filter((r) => r.postalCode)
          .map((r) => ({ ...r, lat: r.lat, lon: r.lon })) ?? [];
      setResults(items);
      setIsOpen(!justSelectedRef.current && isFocusedRef.current && items.length > 0);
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
    debounceRef.current = setTimeout(() => {
      justSelectedRef.current = false;
      search(value);
    }, 300);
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
        justSelectedRef.current = true;
        onSelect(entry);
        setIsOpen(false);
        inputRef.current?.blur();
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          id={inputId}
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            isFocusedRef.current = true;
            if (results.length > 0) setIsOpen(true);
          }}
          onBlur={() => {
            isFocusedRef.current = false;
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
      {isOpen && results.length > 0 && (
        <div
          id={listboxId}
          className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-64 overflow-y-auto"
          role="listbox"
          tabIndex={-1}
        >
          {results.map((entry, i) => (
            <div
              key={entry.displayName}
              role="option"
              aria-selected={i === activeIndex}
              tabIndex={-1}
              onMouseDown={(e) => {
                e.preventDefault();
                justSelectedRef.current = true;
                onSelect(entry);
                setIsOpen(false);
                inputRef.current?.blur();
              }}
              onMouseEnter={() => setActiveIndex(i)}
              className={`px-3 py-2.5 cursor-pointer text-sm select-none ${
                i === activeIndex
                  ? "bg-[var(--brand-mist)] text-[var(--brand-slate)]"
                  : "text-gray-800 hover:bg-gray-50"
              }`}
            >
              {entry.displayName}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

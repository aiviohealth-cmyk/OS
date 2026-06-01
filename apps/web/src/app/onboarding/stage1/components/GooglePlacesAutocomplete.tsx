"use client";

import { useEffect, useId, useState } from "react";

interface Suggestion {
  name: string;
  postalCode: string;
  latitude: number;
  longitude: number;
}

interface GooglePlacesAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (suggestion: Suggestion) => void;
  onBlur?: () => void;
  placeholder?: string;
}

export default function GooglePlacesAutocomplete({
  value,
  onChange,
  onSelect,
  onBlur,
  placeholder = "Ort oder Adresse suchen...",
}: GooglePlacesAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const id = useId();

  // Mock suggestions based on design spec
  const mockSuggestions = [
    {
      name: "Augsburger Straße 1, 80337 München",
      postalCode: "80337",
      latitude: 48.137154,
      longitude: 11.576124,
    },
    {
      name: "Augsburger Straße 21, 80337 München",
      postalCode: "80337",
      latitude: 48.138154,
      longitude: 11.577124,
    },
    {
      name: "Augsburger Platz 1, 80337 München",
      postalCode: "80337",
      latitude: 48.139154,
      longitude: 11.578124,
    },
  ];

  useEffect(() => {
    if (value.length === 0) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    setLoading(true);
    // Simulate API delay
    const timer = setTimeout(() => {
      // Filter mock suggestions based on input
      const filtered = mockSuggestions.filter((s) =>
        s.name.toLowerCase().includes(value.toLowerCase())
      );
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
      setLoading(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [value]);

  const handleSelect = (suggestion: Suggestion) => {
    onChange(suggestion.name);
    onSelect(suggestion);
    setShowSuggestions(false);
  };

  const handleBlur = () => {
    // Delay hiding to allow click
    setTimeout(() => {
      setShowSuggestions(false);
      if (onBlur) onBlur();
    }, 200);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" && suggestions.length > 0) {
      e.preventDefault();
      const first = document.getElementById(`${id}-suggestion-0`);
      first?.focus();
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        Ort/Adresse
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={placeholder}
        aria-autocomplete="list"
        aria-expanded={showSuggestions}
        aria-controls={showSuggestions ? `${id}-suggestions` : undefined}
        className="w-full px-3 py-3 text-sm rounded-lg border bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:border-transparent focus:ring-[var(--color-info)]"
      />
      {loading && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--brand-ink)] border-t-transparent" />
        </div>
      )}
      {showSuggestions && (
        <div
          id={`${id}-suggestions`}
          role="listbox"
          aria-label="Adressvorschläge"
          tabIndex={0}
          className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto"
        >
          {suggestions.map((suggestion, idx) => (
            <div
              key={suggestion.name}
              id={`${id}-suggestion-${idx}`}
              role="option"
              aria-selected="true"
              tabIndex={0}
              onClick={() => handleSelect(suggestion)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleSelect(suggestion);
                } else if (e.key === "ArrowDown") {
                  e.preventDefault();
                  const next = document.getElementById(`${id}-suggestion-${idx + 1}`);
                  next?.focus();
                } else if (e.key === "ArrowUp" && idx > 0) {
                  e.preventDefault();
                  const prev = document.getElementById(`${id}-suggestion-${idx - 1}`);
                  prev?.focus();
                } else if (e.key === "Escape") {
                  setShowSuggestions(false);
                }
              }}
              className="px-3 py-2 hover:bg-gray-50 cursor-pointer flex items-center gap-3"
            >
              <svg
                className="w-4 h-4 text-gray-400 flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <title>Standort</title>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              <div className="flex-1 text-sm">
                <div className="font-medium text-gray-900">{suggestion.name}</div>
                <div className="text-xs text-gray-500">PLZ: {suggestion.postalCode}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

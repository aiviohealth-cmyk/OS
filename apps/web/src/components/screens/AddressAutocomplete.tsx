"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Input } from "../atoms/Input";

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    road?: string;
    house_number?: string;
    postcode?: string;
    city?: string;
    town?: string;
    village?: string;
  };
}

export interface AddressSelection {
  displayName: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  lat: number;
  lng: number;
}

interface AddressAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (address: AddressSelection) => void;
  label?: string;
  error?: string;
  id?: string;
}

export function AddressAutocomplete({
  value,
  onChange,
  onSelect,
  label,
  error,
  id = "address-autocomplete",
}: AddressAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const search = useCallback(async (query: string) => {
    if (query.length < 4) {
      setSuggestions([]);
      setIsOpen(false);
      return;
    }
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        format: "json",
        q: query,
        countrycodes: "de",
        limit: "5",
        addressdetails: "1",
      });
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?${params}`,
        {
          headers: { "Accept-Language": "de" },
        },
      );
      const data: NominatimResult[] = await res.json();
      setSuggestions(data);
      setIsOpen(data.length > 0);
    } catch {
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    onChange(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val), 350);
  };

  const handleSelect = (result: NominatimResult) => {
    const addr = result.address ?? {};
    const city = addr.city ?? addr.town ?? addr.village ?? "";
    const selection: AddressSelection = {
      displayName: result.display_name,
      street: addr.road ?? "",
      houseNumber: addr.house_number ?? "",
      postalCode: addr.postcode ?? "",
      city,
      lat: Number.parseFloat(result.lat),
      lng: Number.parseFloat(result.lon),
    };
    onChange(
      `${selection.street} ${selection.houseNumber}, ${selection.postalCode} ${city}`,
    );
    setSuggestions([]);
    setIsOpen(false);
    onSelect(selection);
  };

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={containerRef} className="relative w-full">
      <Input
        id={id}
        label={label}
        value={value}
        onChange={handleChange}
        error={error}
        placeholder="Straße, Hausnummer, PLZ Stadt"
        autoComplete="off"
      />
      {isLoading && (
        <p className="text-caption text-slate-500 dark:text-slate-400 mt-1">
          Suche…
        </p>
      )}
      {isOpen && suggestions.length > 0 && (
        <ul className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md shadow-lg max-h-48 overflow-y-auto">
          {suggestions.map((s) => (
            <li key={s.place_id}>
              <button
                type="button"
                onClick={() => handleSelect(s)}
                className="w-full text-left px-3 py-2 text-caption text-slate-900 dark:text-slate-50 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              >
                {s.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

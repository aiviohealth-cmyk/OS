"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { useLeistungskomplexe } from "@/hooks/useEinsaetze";
import type { Leistungskomplex } from "@/lib/api/einsaetze";
import { useMemo, useState } from "react";

interface LkComboboxProps {
  bundesland: string;
  onSelect: (leistung: Leistungskomplex) => void;
  onClose: () => void;
  existingLeistungIds?: string[];
}

export function LkCombobox({
  bundesland,
  onSelect,
  onClose,
  existingLeistungIds = [],
}: LkComboboxProps) {
  const { data: leistungskomplexe, isLoading } = useLeistungskomplexe(bundesland);
  const [filter, setFilter] = useState("");

  const filtered = useMemo(() => {
    if (!leistungskomplexe) return [];

    return leistungskomplexe
      .filter((lk) => !existingLeistungIds.includes(lk.id))
      .filter((lk) => {
        if (!filter) return true;
        const searchLower = filter.toLowerCase();
        return (
          lk.nr.toLowerCase().includes(searchLower) || lk.name.toLowerCase().includes(searchLower)
        );
      })
      .slice(0, 10);
  }, [leistungskomplexe, filter, existingLeistungIds]);

  const handleSelect = (lk: Leistungskomplex) => {
    onSelect(lk);
    setFilter("");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20">
      <BackdropOverlay onClick={onClose} />
      <div className="relative z-10 bg-white rounded-lg shadow-2xl w-full max-w-md p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold">Leistungskomplex hinzufügen</h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-label="Close"
              role="img"
            >
              <title>Schließen</title>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <input
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Suche nach LK-Nummer oder Name..."
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] mb-3"
        />

        {isLoading ? (
          <div className="text-center py-8 text-gray-500">Lade Leistungskomplexe...</div>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                {filter ? "Keine Ergebnisse gefunden" : "Keine Leistungskomplexe verfügbar"}
              </div>
            ) : (
              filtered.map((lk) => (
                <button
                  key={lk.id}
                  type="button"
                  onClick={() => handleSelect(lk)}
                  className="w-full text-left p-3 hover:bg-gray-50 border-b last:border-b-0 transition-colors"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-medium text-gray-900">
                        {lk.nr} · {lk.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {lk.minutes} min · {(lk.amountCents / 100).toFixed(2)} €
                      </div>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

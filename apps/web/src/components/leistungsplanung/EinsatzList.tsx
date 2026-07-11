"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { useCreateEinsatz } from "@/hooks/useEinsaetze";
import type { Einsatz } from "@/lib/api/einsaetze";
import { useState } from "react";
import { EinsatzCard } from "./EinsatzCard";

interface EinsatzListProps {
  patientId: string;
  planId: string;
  bundesland: string;
  einsaetze?: Einsatz[];
  isLoading?: boolean;
}

const STANDARD_EINSAETZE = [
  { name: "Früh", timeWindow: "06:00–09:00" },
  { name: "Vormittag", timeWindow: "09:00–12:00" },
  { name: "Mittag", timeWindow: "12:00–14:00" },
  { name: "Nachmittag", timeWindow: "14:00–18:00" },
  { name: "Abend", timeWindow: "18:00–22:00" },
];

export function EinsatzList({
  patientId,
  planId,
  bundesland,
  einsaetze = [],
  isLoading = false,
}: EinsatzListProps) {
  const [showStandard, setShowStandard] = useState(false);
  const createMutation = useCreateEinsatz(patientId, planId);

  const handleAddEinsatz = () => {
    createMutation.mutate({
      name: "Neuer Einsatz",
      timeWindow: "08:00–10:00",
      timeWindowType: "pflicht",
      wochentage: [1, 2, 3, 4, 5],
      intervall: "daily",
    });
  };

  const handleAddStandard = () => {
    STANDARD_EINSAETZE.forEach((standard, index) => {
      createMutation.mutate({
        name: standard.name,
        timeWindow: standard.timeWindow,
        timeWindowType: "pflicht",
        wochentage: [1, 2, 3, 4, 5],
        intervall: "daily",
        sortOrder: index,
      });
    });
    setShowStandard(false);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white rounded-lg border p-4 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-1/3 mb-2" />
            <div className="h-3 bg-gray-200 rounded w-1/4 mb-4" />
            <div className="h-8 bg-gray-200 rounded w-full mb-2" />
            <div className="h-20 bg-gray-200 rounded w-full" />
          </div>
        ))}
      </div>
    );
  }

  if (!einsaetze || einsaetze.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="mb-4">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-label="Keine Einsätze"
            role="img"
          >
            <title>Keine Einsätze</title>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M12 6v6m0 0v6m0-6h6m-6 0H6"
            />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Keine Einsätze vorhanden</h3>
        <p className="text-gray-500 mb-6">
          Erstellen Sie Ihren ersten Einsatz oder übernehmen Sie einen Vorschlag.
        </p>
        <div className="flex gap-3 justify-center">
          <button
            type="button"
            onClick={handleAddEinsatz}
            className="px-4 py-2 bg-[var(--brand-ink)] text-white rounded-md hover:bg-[var(--brand-slate)] transition-colors"
          >
            + Einsatz
          </button>
          <button
            type="button"
            onClick={() => setShowStandard(true)}
            className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
          >
            Vorschlag übernehmen
          </button>
        </div>

        {showStandard && (
          <div className="fixed inset-0 z-50 flex items-center justify-center mt-8">
            <BackdropOverlay onClick={() => setShowStandard(false)} />
            <div className="relative z-10 bg-white rounded-lg shadow-2xl p-6 max-w-md">
              <h3 className="text-lg font-semibold mb-3">Standard-Vorschlag übernehmen?</h3>
              <p className="text-gray-600 mb-4">
                Dies erstellt 5 Standard-Einsätze (Früh, Vormittag, Mittag, Nachmittag, Abend) mit
                Standard-Zeitfenstern.
              </p>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowStandard(false)}
                  className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={handleAddStandard}
                  className="px-4 py-2 bg-[var(--brand-ink)] text-white rounded-md hover:bg-[var(--brand-slate)] transition-colors"
                >
                  Übernehmen
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-gray-900">Einsätze</h3>
        <button
          type="button"
          onClick={handleAddEinsatz}
          className="text-sm text-[var(--brand-ink)] hover:text-[var(--brand-ink)] font-medium"
        >
          + Einsatz
        </button>
      </div>
      <div className="space-y-4">
        {einsaetze.map((einsatz) => (
          <EinsatzCard
            key={einsatz.id}
            einsatz={einsatz}
            patientId={patientId}
            bundesland={bundesland}
          />
        ))}
      </div>
    </div>
  );
}

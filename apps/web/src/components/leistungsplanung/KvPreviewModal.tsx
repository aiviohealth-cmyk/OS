"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { useState } from "react";
import type { KlientenEinsatz } from "@/lib/api/leistungsplanung";

interface KvPreviewModalProps {
  einsaetze: KlientenEinsatz[];
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function KvPreviewModal({ einsaetze, onConfirm, onCancel }: KvPreviewModalProps) {
  const [isCreating, setIsCreating] = useState(false);

  const totalPositions = einsaetze.reduce(
    (sum, einsatz) => sum + (einsatz.leistungen?.length || 0),
    0
  );

  const handleConfirm = async () => {
    setIsCreating(true);
    try {
      await onConfirm();
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <BackdropOverlay onClick={onCancel} className="bg-black/40" />
      <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden mx-4 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-semibold text-gray-900">Kostenvoranschlag erstellen</h2>
            <p className="text-xs text-gray-500 mt-0.5">Vorschau der zu erstellenden Leistungen</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Schließen"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-600">Anzahl Einsätze:</span>
              <span className="font-medium">{einsaetze.length}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Anzahl Leistungen:</span>
              <span className="font-medium">{totalPositions}</span>
            </div>
          </div>

          <div className="space-y-3">
            {einsaetze.map((einsatz) => (
              <div key={einsatz.id} className="border border-gray-200 rounded-lg p-3">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-semibold text-gray-900">{einsatz.name}</h4>
                  {einsatz.wunschzeit && (
                    <span className="text-xs text-gray-500">{einsatz.wunschzeit}</span>
                  )}
                </div>
                {einsatz.leistungen && einsatz.leistungen.length > 0 ? (
                  <ul className="space-y-1">
                    {einsatz.leistungen.map((pos) => (
                      <li key={pos.id} className="flex items-center justify-between text-xs py-1">
                        <span className="font-medium text-gray-700">{pos.leistungName}</span>
                        <span className="text-gray-500">
                          {pos.menge} {pos.einheit}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-gray-400">Keine Leistungen zugewiesen</p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-100 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isCreating}
            className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors disabled:opacity-50"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isCreating || einsaetze.length === 0}
            className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] hover:bg-[var(--brand-ink)] rounded-md transition-colors disabled:opacity-50"
          >
            {isCreating ? "Erstelle..." : "Kostenvoranschlag erstellen"}
          </button>
        </div>
      </div>
    </div>
  );
}

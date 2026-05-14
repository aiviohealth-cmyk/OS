"use client";

import { useState, useCallback } from "react";
function Search({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function X({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function Plus({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function Clock({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function Euro({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 10h12" />
      <path d="M4 14h9" />
      <path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2" />
    </svg>
  );
}
import type { AddUnverplanteLeistungInput } from "@/lib/api/leistungsplanung";

interface LkEntry {
  id: string;
  lkNumber: string;
  name: string;
  sgbType: "XI" | "V";
  basePriceCents: number;
  timeMinutes: number;
  bundesland: string;
}

interface LkKatalogModalProps {
  bundesland: string;
  onAdd: (input: AddUnverplanteLeistungInput) => void;
  onClose: () => void;
}

// Minimal inline catalog — real data comes from API /v1/leistungskomplexe
const SAMPLE_LKS: LkEntry[] = [
  {
    id: "lk-01",
    lkNumber: "01",
    name: "Kleine Morgen- oder Abendtoilette",
    sgbType: "XI",
    basePriceCents: 1450,
    timeMinutes: 15,
    bundesland: "NRW",
  },
  {
    id: "lk-02",
    lkNumber: "02",
    name: "Große Morgen- oder Abendtoilette",
    sgbType: "XI",
    basePriceCents: 2650,
    timeMinutes: 30,
    bundesland: "NRW",
  },
  {
    id: "lk-04",
    lkNumber: "04",
    name: "Hauswirtschaftliche Versorgung",
    sgbType: "XI",
    basePriceCents: 1800,
    timeMinutes: 20,
    bundesland: "NRW",
  },
  {
    id: "lk-06",
    lkNumber: "06",
    name: "Lagern und Betten",
    sgbType: "XI",
    basePriceCents: 1100,
    timeMinutes: 10,
    bundesland: "NRW",
  },
  {
    id: "lk-08",
    lkNumber: "08",
    name: "Hilfe beim Essen",
    sgbType: "XI",
    basePriceCents: 1600,
    timeMinutes: 20,
    bundesland: "NRW",
  },
  {
    id: "lk-10",
    lkNumber: "10",
    name: "Begleitung",
    sgbType: "XI",
    basePriceCents: 3200,
    timeMinutes: 40,
    bundesland: "NRW",
  },
  {
    id: "lk-v1",
    lkNumber: "V-01",
    name: "Verbandwechsel einfach",
    sgbType: "V",
    basePriceCents: 2200,
    timeMinutes: 15,
    bundesland: "NRW",
  },
  {
    id: "lk-v2",
    lkNumber: "V-02",
    name: "Verbandwechsel komplex",
    sgbType: "V",
    basePriceCents: 4500,
    timeMinutes: 30,
    bundesland: "NRW",
  },
  {
    id: "lk-v3",
    lkNumber: "V-03",
    name: "Medikamentengabe",
    sgbType: "V",
    basePriceCents: 1200,
    timeMinutes: 10,
    bundesland: "NRW",
  },
  {
    id: "lk-v4",
    lkNumber: "V-04",
    name: "Injektionen subkutan",
    sgbType: "V",
    basePriceCents: 1500,
    timeMinutes: 10,
    bundesland: "NRW",
  },
];

function formatCents(cents: number) {
  return (cents / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
}

export function LkKatalogModal({ bundesland, onAdd, onClose }: LkKatalogModalProps) {
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState<string | null>(null);

  const filtered = SAMPLE_LKS.filter(
    (lk) =>
      lk.bundesland === bundesland &&
      (lk.lkNumber.toLowerCase().includes(query.toLowerCase()) ||
        lk.name.toLowerCase().includes(query.toLowerCase()))
  );

  const handleAdd = useCallback(
    async (lk: LkEntry) => {
      setAdding(lk.id);
      try {
        onAdd({
          leistungskomplexId: lk.id,
          sourceType: "catalog",
          description: `${lk.lkNumber} — ${lk.name}`,
          basePriceCents: lk.basePriceCents,
          timeMinutes: lk.timeMinutes,
          sgbType: lk.sgbType,
          budgetArt: lk.sgbType === "V" ? "behandlungspflege" : "sachleistung",
        });
      } finally {
        setAdding(null);
      }
    },
    [onAdd]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-sm font-semibold text-gray-900">Leistungskatalog — {bundesland}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="px-4 py-3 border-b border-gray-100">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="LK-Nummer oder Name suchen…"
              className="flex-1 bg-transparent text-sm text-gray-900 placeholder-gray-400 outline-none"
            />
          </div>
        </div>

        {/* List */}
        <div className="max-h-[360px] overflow-y-auto divide-y divide-gray-50">
          {filtered.length === 0 ? (
            <p className="px-5 py-8 text-sm text-center text-gray-400">Keine Leistungen gefunden</p>
          ) : (
            filtered.map((lk) => (
              <div
                key={lk.id}
                className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
              >
                <div className="flex-shrink-0">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ${
                      lk.sgbType === "V"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    {lk.sgbType === "V" ? "SGB V" : "SGB XI"} {lk.lkNumber}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{lk.name}</p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="flex items-center gap-1 text-xs text-gray-500">
                      <Clock className="w-3 h-3" />
                      {lk.timeMinutes} min
                    </span>
                    <span className="flex items-center gap-1 text-xs text-gray-500">
                      <Euro className="w-3 h-3" />
                      {formatCents(lk.basePriceCents)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleAdd(lk)}
                  disabled={adding === lk.id}
                  className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-medium rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Hinzufügen
                </button>
              </div>
            ))
          )}
        </div>

        <div className="px-5 py-3 border-t border-gray-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}

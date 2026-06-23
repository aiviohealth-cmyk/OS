"use client";

import { useState } from "react";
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

function Trash2({ className }: { className?: string }) {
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
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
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

function GripVertical({ className }: { className?: string }) {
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
      <circle cx="9" cy="12" r="1" />
      <circle cx="9" cy="5" r="1" />
      <circle cx="9" cy="19" r="1" />
      <circle cx="15" cy="12" r="1" />
      <circle cx="15" cy="5" r="1" />
      <circle cx="15" cy="19" r="1" />
    </svg>
  );
}

function AlertCircle({ className }: { className?: string }) {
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
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function Stethoscope({ className }: { className?: string }) {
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
      <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
      <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
      <circle cx="20" cy="10" r="2" />
    </svg>
  );
}

function BookOpen({ className }: { className?: string }) {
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
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}
import type {
  AddUnverplanteLeistungInput,
  UnverplanteLeistung,
  KostentraegerType,
} from "@/lib/api/leistungsplanung";
import { LkKatalogModal } from "./LkKatalogModal";

interface UnverplanteLeistungenPoolProps {
  patientId: string;
  planId: string;
  leistungen: UnverplanteLeistung[];
  bundesland?: string;
  onAdd: (input: AddUnverplanteLeistungInput) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onUpdateKostentraeger?: (id: string, kostentraeger: KostentraegerType) => Promise<void>;
  onToast?: (msg: string) => void;
  isLoading?: boolean;
}

function formatCents(cents: number) {
  return (cents / 100).toLocaleString("de-DE", {
    style: "currency",
    currency: "EUR",
  });
}

const SOURCE_BADGE: Record<string, { label: string; className: string }> = {
  catalog: { label: "Katalog", className: "bg-emerald-50 text-emerald-700" },
  hkp_verordnung: { label: "HKP", className: "bg-[var(--brand-mist)] text-[var(--brand-ink)]" },
  manual: { label: "Manuell", className: "bg-gray-100 text-gray-600" },
  privat: { label: "Privat", className: "bg-purple-50 text-purple-700" },
};

const SGB_BADGE: Record<string, string> = {
  XI: "SGB XI",
  V: "SGB V",
  privat: "Privat",
};

const KOSTENTRAEGER_OPTIONS: { value: KostentraegerType; label: string }[] = [
  { value: "SGB_XI", label: "SGB XI" },
  { value: "SGB_V", label: "SGB V" },
  { value: "SGB_XII", label: "SGB XII" },
  { value: "Selbstzahler", label: "Selbstzahler" },
];

export function UnverplanteLeistungenPool({
  patientId,
  planId,
  leistungen,
  bundesland = "NRW",
  onAdd,
  onRemove,
  onUpdateKostentraeger,
  onToast,
  isLoading,
}: UnverplanteLeistungenPoolProps) {
  const [showKatalog, setShowKatalog] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const handleAdd = async (input: AddUnverplanteLeistungInput) => {
    await onAdd(input);
    setShowKatalog(false);
  };

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    try {
      await onRemove(id);
    } finally {
      setRemovingId(null);
    }
  };

  const handleKostentraegerChange = async (id: string, value: KostentraegerType) => {
    if (onUpdateKostentraeger) {
      await onUpdateKostentraeger(id, value);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Unverplante Leistungen</h3>
            <p className="text-xs text-gray-600 mt-0.5">
              {leistungen.length} Leistung{leistungen.length !== 1 ? "en" : ""} im Puffer
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowKatalog(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-emerald-500"
            >
              <BookOpen className="w-4 h-4" />
              Katalog
            </button>
            <button
              type="button"
              onClick={() =>
                onAdd({
                  sourceType: "manual",
                  description: "Neue Leistung",
                  basePriceCents: 0,
                  sgbType: "XI",
                  budgetArt: "sachleistung",
                })
              }
              className="flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-emerald-500"
            >
              <Plus className="w-4 h-4" />
              Manuell
            </button>
          </div>
        </div>

        {/* Empty state */}
        {!isLoading && leistungen.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 px-6 gap-3">
            <div className="w-10 h-10 rounded-xl bg-gray-50 flex items-center justify-center">
              <Stethoscope className="w-5 h-5 text-gray-300" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-600">Noch keine Leistungen</p>
              <p className="text-xs text-gray-600 mt-1">
                Füge Leistungen aus dem Katalog, einer HKP-Verordnung oder manuell hinzu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowKatalog(true)}
              className="flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-emerald-500"
            >
              <Plus className="w-4 h-4" />
              Aus Katalog
            </button>
          </div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="divide-y divide-gray-50">
            {[1, 2, 3].map((i) => (
              <div key={i} className="px-4 py-3 flex gap-3 animate-pulse">
                <div className="w-5 h-5 bg-gray-100 rounded mt-0.5" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-gray-100 rounded w-3/4" />
                  <div className="h-2.5 bg-gray-50 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* List */}
        {!isLoading && leistungen.length > 0 && (
          <div className="divide-y divide-gray-50">
            {leistungen.map((lk) => {
              const sourceBadge = SOURCE_BADGE[lk.sourceType] || SOURCE_BADGE.manual;
              const isRemoving = removingId === lk.id;
              return (
                <div
                  key={lk.id}
                  className={`flex items-start gap-3 px-4 py-3 transition-all ${
                    isRemoving ? "opacity-50" : "hover:bg-gray-50/60"
                  }`}
                >
                  {/* Drag handle placeholder — becomes active in EinsatzplanungTab */}
                  <GripVertical className="w-4 h-4 text-gray-300 mt-0.5 flex-shrink-0 cursor-grab" />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span
                        className={`inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${sourceBadge!.className}`}
                      >
                        {sourceBadge!.label}
                      </span>
                      {lk.sgbType && (
                        <span className="text-xs text-gray-600 font-medium">
                          {SGB_BADGE[lk.sgbType] ?? lk.sgbType}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-medium text-gray-900 mt-0.5 truncate">
                      {lk.description}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      {lk.timeMinutes && (
                        <span className="flex items-center gap-1 text-xs text-gray-600">
                          <Clock className="w-3 h-3" />
                          {lk.timeMinutes} min
                        </span>
                      )}
                      <span className="text-xs text-gray-600">
                        {formatCents(lk.basePriceCents)} / Einsatz
                      </span>
                    </div>
                    {onUpdateKostentraeger && (
                      <div className="mt-2">
                        <select
                          aria-label={`Kostenträger für ${lk.description}`}
                          value={lk.kostentraeger ?? "SGB_XI"}
                          onChange={(e) =>
                            handleKostentraegerChange(lk.id, e.target.value as KostentraegerType)
                          }
                          className="min-h-[44px] text-sm border border-gray-200 rounded px-3 py-2.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1"
                        >
                          {KOSTENTRAEGER_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(lk.id)}
                    disabled={isRemoving}
                    className="flex-shrink-0 min-w-[44px] min-h-[44px] p-2.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:pointer-events-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* HKP entry point teaser */}
        <div className="px-4 py-3 border-t border-gray-100 bg-[var(--brand-mist)]/40">
          <button
            type="button"
            className="flex items-center gap-2 text-xs text-[var(--brand-ink)] hover:text-[var(--brand-ink)] font-medium"
            onClick={() => {
              // HKP scan flow — placeholder for GRAAAAAA-2020
              onToast?.("HKP-Verordnung scannen kommt bald");
            }}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            HKP-Verordnung erfassen (Scan oder manuell)
          </button>
        </div>
      </div>

      {showKatalog && (
        <LkKatalogModal
          bundesland={bundesland}
          onAdd={handleAdd}
          onClose={() => setShowKatalog(false)}
        />
      )}
    </>
  );
}

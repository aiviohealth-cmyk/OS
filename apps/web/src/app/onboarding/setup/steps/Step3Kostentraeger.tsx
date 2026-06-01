"use client";

import { useEffect, useId, useState } from "react";
import type { SetupData } from "../SetupWizard";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface Kostentraeger {
  id: string;
  name: string;
  ikNummer?: string;
  typ: string;
}

// Fallback mock data if the API isn't available yet
const MOCK_KOSTENTRAEGER: Kostentraeger[] = [
  {
    id: "kt-1",
    name: "AOK Rheinland/Hamburg",
    ikNummer: "104212505",
    typ: "Pflegekasse",
  },
  { id: "kt-2", name: "Barmer GEK", ikNummer: "104422093", typ: "Pflegekasse" },
  {
    id: "kt-3",
    name: "Techniker Krankenkasse",
    ikNummer: "101575519",
    typ: "Pflegekasse",
  },
  {
    id: "kt-4",
    name: "DAK-Gesundheit",
    ikNummer: "103411401",
    typ: "Pflegekasse",
  },
  { id: "kt-5", name: "Sozialamt Köln", typ: "Sozialamt" },
  { id: "kt-6", name: "Sozialamt Düsseldorf", typ: "Sozialamt" },
];

interface Props {
  data: SetupData;
  onNext: (data: Partial<SetupData>) => void;
  onBack: () => void;
}

export default function Step3Kostentraeger({ data, onNext, onBack }: Props) {
  const uid = useId();
  const [all, setAll] = useState<Kostentraeger[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set(data.kostentraegerIds ?? []));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("auth-token");
    fetch(`${API_URL}/api/v1/kostentraeger`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((items) => setAll(items && items.length > 0 ? items : MOCK_KOSTENTRAEGER))
      .catch(() => setAll(MOCK_KOSTENTRAEGER))
      .finally(() => setLoading(false));
  }, []);

  const filtered = query.trim()
    ? all.filter(
        (k: Kostentraeger) =>
          k.name.toLowerCase().includes(query.toLowerCase()) || (k.ikNummer ?? "").includes(query)
      )
    : all;

  function toggle(id: string) {
    setSelected((prev: Set<string>) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    setError("");
  }

  function handleNext() {
    if (selected.size === 0) {
      setError("Mindestens einen Kostenträger auswählen");
      return;
    }
    onNext({ kostentraegerIds: [...selected] });
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-800 mb-1">Kostenträger</h2>
        <p className="text-sm text-gray-500">
          Wählen Sie die Kostenträger, mit denen Sie abrechnen.
        </p>
      </div>

      {/* Search */}
      <div>
        <label htmlFor={`${uid}-search`} className="sr-only">
          Kostenträger suchen
        </label>
        <input
          id={`${uid}-search`}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Kostenträger oder IK-Nummer suchen…"
          className="w-full px-3 py-3 text-sm rounded-lg border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[var(--color-info)] focus:border-transparent min-h-[44px]"
        />
      </div>

      {/* Selected chips */}
      {selected.size > 0 && (
        <div className="flex flex-wrap gap-2">
          {[...selected].map((id: string) => {
            const kt = all.find((k: Kostentraeger) => k.id === id);
            if (!kt) return null;
            return (
              <span
                key={id}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gray-100 text-[var(--brand-slate)] text-xs font-medium"
              >
                {kt.name}
                <button
                  type="button"
                  onClick={() => toggle(id)}
                  className="hover:text-[var(--brand-ink)] focus-visible:outline-none"
                  aria-label={`${kt.name} entfernen`}
                >
                  ×
                </button>
              </span>
            );
          })}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="w-5 h-5 border-2 border-[var(--brand-ink)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <ul
          className="max-h-60 overflow-y-auto divide-y divide-gray-100 border border-gray-200 rounded-xl"
          aria-label="Kostenträger-Liste"
        >
          {filtered.length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-gray-500">
              Keine Treffer für „{query}"
            </li>
          ) : (
            filtered.map((kt: Kostentraeger) => {
              const isSelected = selected.has(kt.id);
              return (
                <li key={kt.id}>
                  <button
                    type="button"
                    onClick={() => toggle(kt.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors min-h-[52px] ${
                      isSelected ? "bg-[var(--brand-mist)]" : "bg-white hover:bg-gray-50"
                    }`}
                    aria-pressed={isSelected}
                  >
                    <div
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                        isSelected
                          ? "bg-[var(--brand-ink)] border-[var(--brand-ink)]"
                          : "border-gray-300"
                      }`}
                      aria-hidden="true"
                    >
                      {isSelected && (
                        <svg
                          className="w-3 h-3 text-white"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{kt.name}</p>
                      <p className="text-xs text-gray-500">
                        {kt.typ}
                        {kt.ikNummer ? ` · IK ${kt.ikNummer}` : ""}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="w-1/3 min-h-[48px] bg-white text-gray-700 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          ← Zurück
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="flex-1 min-h-[48px] bg-[var(--brand-ink)] text-white rounded-lg text-sm font-medium hover:bg-[var(--brand-slate)] active:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-info)] focus-visible:ring-offset-2"
        >
          Weiter →
        </button>
      </div>
    </div>
  );
}

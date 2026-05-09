"use client";

import { useState, useEffect } from "react";
import type { SetupData } from "../SetupWizard";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface StaffMember {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  qualifications: string[];
}

const QUALIFICATION_OPTIONS = [
  "Examinierte Pflegekraft",
  "Pflegehilfskraft",
  "Betreuungsassistenz",
  "Hauswirtschaft",
  "Fahrer",
];

interface Props {
  data: SetupData;
  onNext: (data: Partial<SetupData>) => void;
  onSkip: () => void;
  onBack: () => void;
}

export default function Step2Mitarbeiter({
  data,
  onNext,
  onSkip,
  onBack,
}: Props) {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [selected, setSelected] = useState<Set<string>>(
    new Set(data.mitarbeiterIds ?? []),
  );
  const [qualMap, setQualMap] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("auth-token");
    fetch(`${API_URL}/api/v1/staff`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((items: StaffMember[]) => setStaff(items))
      .catch(() => setStaff([]))
      .finally(() => setLoading(false));
  }, []);

  function toggleSelect(id: string) {
    setSelected((prev: Set<string>) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleQual(staffId: string, qual: string) {
    setQualMap((prev: Record<string, string[]>) => {
      const current = prev[staffId] ?? [];
      const next = current.includes(qual)
        ? current.filter((q: string) => q !== qual)
        : [...current, qual];
      return { ...prev, [staffId]: next };
    });
  }

  function handleNext() {
    onNext({ mitarbeiterIds: [...selected] });
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-1">
          Mitarbeiter
        </h2>
        <p className="text-sm text-slate-500">
          Weisen Sie Qualifikationen zu. Dieser Schritt ist optional.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10">
          <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : staff.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-8 text-center">
          <p className="text-sm text-slate-500">
            Noch keine Mitarbeitenden eingeladen.
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Sie können Mitarbeitende später unter <strong>Mitarbeitende</strong>{" "}
            hinzufügen.
          </p>
        </div>
      ) : (
        <ul
          className="space-y-3 max-h-80 overflow-y-auto"
          aria-label="Mitarbeitende"
        >
          {staff.map((s: StaffMember) => {
            const isSelected = selected.has(s.id);
            return (
              <li
                key={s.id}
                className="rounded-xl border border-slate-200 overflow-hidden"
              >
                <div
                  className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors ${
                    isSelected ? "bg-blue-50" : "bg-white hover:bg-slate-50"
                  }`}
                  // biome-ignore lint/a11y/useSemanticElements: custom checkbox-like listitem needs div for drag and layout flexibility
                  onClick={() => toggleSelect(s.id)}
                  role="checkbox"
                  aria-checked={isSelected}
                  tabIndex={0}
                  onKeyDown={(e) => e.key === " " && toggleSelect(s.id)}
                >
                  <div
                    className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                      isSelected
                        ? "bg-blue-600 border-blue-600"
                        : "border-slate-300"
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
                    <p className="text-sm font-medium text-slate-900">
                      {s.firstName} {s.lastName}
                    </p>
                    <p className="text-xs text-slate-500">{s.role}</p>
                  </div>
                </div>

                {isSelected && (
                  <div className="px-4 pb-3 pt-2 border-t border-slate-100 bg-blue-50">
                    <p className="text-xs font-medium text-slate-600 mb-2">
                      Qualifikationen:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {QUALIFICATION_OPTIONS.map((q) => {
                        const active = (qualMap[s.id] ?? []).includes(q);
                        return (
                          <button
                            key={q}
                            type="button"
                            onClick={() => toggleQual(s.id, q)}
                            className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors min-h-[32px] ${
                              active
                                ? "bg-blue-600 border-blue-600 text-white"
                                : "bg-white border-slate-300 text-slate-700 hover:border-blue-400"
                            }`}
                          >
                            {q}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="w-1/4 min-h-[48px] bg-white text-slate-700 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
        >
          ←
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="flex-1 min-h-[48px] bg-white text-slate-600 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
        >
          Überspringen
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="flex-1 min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          Weiter →
        </button>
      </div>
    </div>
  );
}

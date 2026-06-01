"use client";

import { useId, useState } from "react";
import type { SetupData } from "../SetupWizard";

const TARIF_OPTIONS = [
  {
    value: "TVoeD",
    label: "TVöD",
    description: "Tarifvertrag für den öffentlichen Dienst",
  },
  {
    value: "BPA",
    label: "BPA",
    description: "Bundesverband privater Anbieter sozialer Dienste",
  },
  {
    value: "AVR",
    label: "AVR",
    description: "Arbeitsvertragsrichtlinien (kirchlich)",
  },
  {
    value: "Kirchlich",
    label: "Kirchlicher TV",
    description: "Eigene kirchliche Tarifverträge (z.B. DBK, AVR-KMG)",
  },
  {
    value: "OhneTV",
    label: "Ohne Tarifvertrag",
    description: "Individuelle Arbeitsverträge",
  },
];

interface Props {
  data: SetupData;
  onNext: (data: Partial<SetupData>) => void;
  onSkip: () => void;
  onBack: () => void;
}

export default function Step4Tarifvertraege({ data, onNext, onSkip, onBack }: Props) {
  const uid = useId();
  const [selected, setSelected] = useState(data.tarifvertrag ?? "");

  function handleNext() {
    onNext({ tarifvertrag: selected || undefined });
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-800 mb-1">Tarifverträge</h2>
        <p className="text-sm text-gray-500">
          Welcher Tarifvertrag gilt für Ihren Pflegedienst? Dieser Schritt ist optional.
        </p>
      </div>

      <fieldset>
        <legend className="sr-only">Tarifvertrag auswählen</legend>
        <div className="space-y-2">
          {TARIF_OPTIONS.map((opt) => {
            const isSelected = selected === opt.value;
            return (
              <label
                key={opt.value}
                htmlFor={`${uid}-${opt.value}`}
                className={`flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-colors min-h-[60px] ${
                  isSelected
                    ? "bg-[var(--brand-mist)] border-[var(--brand-ink)]"
                    : "bg-white border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                }`}
              >
                <input
                  id={`${uid}-${opt.value}`}
                  type="radio"
                  name="tarifvertrag"
                  value={opt.value}
                  checked={isSelected}
                  onChange={() => setSelected(opt.value)}
                  className="sr-only"
                />
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                    isSelected ? "border-[var(--brand-ink)]" : "border-gray-300"
                  }`}
                  aria-hidden="true"
                >
                  {isSelected && <div className="w-2.5 h-2.5 rounded-full bg-[var(--brand-ink)]" />}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">{opt.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{opt.description}</p>
                </div>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="w-1/4 min-h-[48px] bg-white text-gray-700 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          ←
        </button>
        <button
          type="button"
          onClick={onSkip}
          className="flex-1 min-h-[48px] bg-white text-gray-600 border border-gray-200 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          Überspringen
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

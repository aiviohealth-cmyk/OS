"use client";

import React, { useState, useEffect } from "react";

export type SalutationValue = "herr" | "frau" | "divers" | "keine_angabe" | "";
export type GenderValue = "male" | "female" | "other" | "";

export interface SalutationGenderWidgetProps {
  salutation: SalutationValue;
  gender: GenderValue;
  onSalutationChange: (value: SalutationValue) => void;
  onGenderChange: (value: GenderValue) => void;
  readOnly?: boolean;
}

const SALUTATION_OPTIONS = [
  { value: "", label: "Bitte wählen" },
  { value: "herr", label: "Herr" },
  { value: "frau", label: "Frau" },
  { value: "divers", label: "Divers" },
  { value: "keine_angabe", label: "Keine Angabe" },
];

const GENDER_OPTIONS = [
  { value: "", label: "Bitte wählen" },
  { value: "male", label: "Männlich" },
  { value: "female", label: "Weiblich" },
  { value: "other", label: "Divers" },
];

const SELECT_CLASS =
  "w-full px-3 py-2 text-sm rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500";
const LABEL_CLASS = "block text-sm font-medium text-gray-900 dark:text-gray-50 mb-1";

/**
 * Shared widget for Anrede (salutation) and Geschlecht (gender) fields.
 *
 * Features:
 * - Anrede as primary dropdown
 * - Geschlecht hidden behind collapsible toggle
 * - Auto-opens toggle when salutation is "divers" or "keine_angabe"
 * - Auto-derives gender from salutation (herr→male, frau→female)
 */
export function SalutationGenderWidget({
  salutation,
  gender,
  onSalutationChange,
  onGenderChange,
  readOnly = false,
}: SalutationGenderWidgetProps) {
  const [isGenderExpanded, setIsGenderExpanded] = useState(false);

  // Auto-expand gender field when salutation requires it
  useEffect(() => {
    if (salutation === "divers" || salutation === "keine_angabe") {
      setIsGenderExpanded(true);
    }
  }, [salutation]);

  // Auto-derive gender from salutation for simple cases
  const handleSalutationChange = (value: SalutationValue) => {
    onSalutationChange(value);

    // Auto-derive gender for herr/frau
    if (value === "herr" && gender !== "male") {
      onGenderChange("male");
    } else if (value === "frau" && gender !== "female") {
      onGenderChange("female");
    }
  };

  if (readOnly) {
    return (
      <div className="space-y-3">
        <div>
          <label className={LABEL_CLASS}>Anrede</label>
          <div className="px-3 py-2 text-sm rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-50">
            {SALUTATION_OPTIONS.find((o) => o.value === salutation)?.label || "-"}
          </div>
        </div>
        <div>
          <label className={LABEL_CLASS}>Geschlecht</label>
          <div className="px-3 py-2 text-sm rounded-md border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-50">
            {GENDER_OPTIONS.find((o) => o.value === gender)?.label || "-"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Anrede (Salutation) - Always visible */}
      <div>
        <label htmlFor="salutation" className={LABEL_CLASS}>
          Anrede
        </label>
        <select
          id="salutation"
          value={salutation}
          onChange={(e) => handleSalutationChange(e.target.value as SalutationValue)}
          className={SELECT_CLASS}
          aria-describedby="salutation-help"
        >
          {SALUTATION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <p id="salutation-help" className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Wählen Sie die Anrede für Briefe und Exporte
        </p>
      </div>

      {/* Geschlecht (Gender) Toggle */}
      <div className="border border-gray-200 dark:border-gray-700 rounded-md p-3 bg-gray-50 dark:bg-gray-800/50">
        <button
          type="button"
          onClick={() => setIsGenderExpanded(!isGenderExpanded)}
          className="flex items-center justify-between w-full text-left"
          aria-expanded={isGenderExpanded}
          aria-controls="gender-details"
        >
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {isGenderExpanded ? "Geschlecht einklappen" : "Geschlecht ausklappen"}
          </span>
          <svg
            className={`w-4 h-4 text-gray-500 transition-transform ${
              isGenderExpanded ? "rotate-180" : ""
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Gender Dropdown - Only visible when expanded */}
        {isGenderExpanded && (
          <div id="gender-details" className="mt-3 animate-fadeIn">
            <label htmlFor="gender" className={LABEL_CLASS}>
              Geschlecht
            </label>
            <select
              id="gender"
              value={gender}
              onChange={(e) => onGenderChange(e.target.value as GenderValue)}
              className={SELECT_CLASS}
            >
              {GENDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Wird für GKV-Exporte und medizinische Berichte verwendet
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

SalutationGenderWidget.displayName = "SalutationGenderWidget";

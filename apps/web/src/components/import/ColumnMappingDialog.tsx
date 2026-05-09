"use client";

import type React from "react";
import { useState } from "react";
import { Button } from "../atoms/Button";
import type { EntityType } from "@/hooks/useImportSession";

const PATIENT_FIELDS: { value: string; label: string }[] = [
  { value: "", label: "— nicht importieren —" },
  { value: "firstName", label: "Vorname" },
  { value: "lastName", label: "Nachname" },
  { value: "dateOfBirth", label: "Geburtsdatum" },
  { value: "gender", label: "Geschlecht" },
  { value: "phone", label: "Telefon" },
  { value: "email", label: "E-Mail" },
  { value: "street", label: "Straße" },
  { value: "houseNumber", label: "Hausnummer" },
  { value: "postalCode", label: "PLZ" },
  { value: "city", label: "Ort" },
  { value: "kostentraegerId", label: "Kostenträger-ID" },
];

const STAFF_FIELDS: { value: string; label: string }[] = [
  { value: "", label: "— nicht importieren —" },
  { value: "firstName", label: "Vorname" },
  { value: "lastName", label: "Nachname" },
  { value: "dateOfBirth", label: "Geburtsdatum" },
  { value: "gender", label: "Geschlecht" },
  { value: "phone", label: "Telefon" },
  { value: "email", label: "E-Mail" },
  { value: "street", label: "Straße" },
  { value: "houseNumber", label: "Hausnummer" },
  { value: "postalCode", label: "PLZ" },
  { value: "city", label: "Ort" },
  { value: "employmentType", label: "Beschäftigungsart" },
  { value: "qualifications", label: "Qualifikationen" },
  { value: "startDate", label: "Eintrittsdatum" },
];

interface ColumnMappingDialogProps {
  entityType: EntityType;
  sourceColumns: string[];
  suggestedMapping: Record<string, string>;
  isPending: boolean;
  error: Error | null;
  onSubmit: (mapping: Record<string, string>) => void;
  onBack: () => void;
}

export const ColumnMappingDialog: React.FC<ColumnMappingDialogProps> = ({
  entityType,
  sourceColumns,
  suggestedMapping,
  isPending,
  error,
  onSubmit,
  onBack,
}) => {
  const [mapping, setMapping] = useState<Record<string, string>>(() => ({
    ...suggestedMapping,
  }));

  const targetFields =
    entityType === "patients" ? PATIENT_FIELDS : STAFF_FIELDS;

  const handleChange = (sourceCol: string, targetField: string) => {
    setMapping((prev) => ({ ...prev, [sourceCol]: targetField }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const filtered = Object.fromEntries(
      Object.entries(mapping).filter(([, v]) => v !== ""),
    );
    onSubmit(filtered);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-caption text-slate-600 dark:text-slate-400">
        Ordnen Sie die Quell-Spalten den AIvio-Feldern zu. Nicht benötigte
        Spalten auf <em>nicht importieren</em> lassen.
      </p>

      {/* Mapping table */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
        {/* Header */}
        <div className="grid grid-cols-2 gap-0 bg-slate-100 dark:bg-slate-800 px-4 py-2">
          <p className="text-caption font-semibold text-slate-700 dark:text-slate-300">
            Quell-Spalte
          </p>
          <p className="text-caption font-semibold text-slate-700 dark:text-slate-300">
            AIvio-Feld
          </p>
        </div>

        {/* Rows */}
        <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
          {sourceColumns.map((col) => (
            <div
              key={col}
              className="grid grid-cols-2 gap-3 items-center px-4 py-3 bg-white dark:bg-slate-800/30"
            >
              <p
                className="text-body text-slate-800 dark:text-slate-200 truncate"
                title={col}
              >
                {col}
              </p>
              <select
                aria-label={`Ziel-Feld für ${col}`}
                value={mapping[col] ?? ""}
                onChange={(e) => handleChange(col, e.target.value)}
                className="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-body text-slate-900 dark:text-slate-50 px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                {targetFields.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="text-caption text-error-600 dark:text-error-400 px-1"
        >
          {error.message}
        </p>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="secondary"
          onClick={onBack}
          disabled={isPending}
        >
          Zurück
        </Button>
        <Button type="submit" isLoading={isPending} fullWidth>
          Vorschau laden
        </Button>
      </div>
    </form>
  );
};

ColumnMappingDialog.displayName = "ColumnMappingDialog";

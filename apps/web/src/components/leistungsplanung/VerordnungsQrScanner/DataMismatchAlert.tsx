"use client";

import type React from "react";
import { useState } from "react";
import type { VerordnungMismatchField } from "@/lib/api/leistungsplanung";

interface DataMismatchAlertProps {
  mismatches: VerordnungMismatchField[];
  onOverridesChange: (overrides: Record<string, string>) => void;
}

export const DataMismatchAlert: React.FC<DataMismatchAlertProps> = ({
  mismatches,
  onOverridesChange,
}) => {
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const toggleField = (field: string, qrWert: string) => {
    const next = { ...checked, [field]: !checked[field] };
    setChecked(next);
    const overrides: Record<string, string> = {};
    for (const [f, isChecked] of Object.entries(next)) {
      if (isChecked) {
        const mismatch = mismatches.find((m) => m.field === f);
        if (mismatch) overrides[f] = mismatch.qrWert;
      }
    }
    onOverridesChange(overrides);
  };

  if (mismatches.length === 0) return null;

  return (
    <div className="rounded-lg border border-accent-300 dark:border-accent-700 bg-accent-50 dark:bg-accent-900/20 p-4 space-y-3">
      <div className="flex items-start gap-2">
        <span
          className="text-accent-600 dark:text-accent-400 text-lg leading-none mt-0.5"
          aria-hidden="true"
        >
          ⚠
        </span>
        <div>
          <p className="text-body font-semibold text-accent-900 dark:text-accent-200">
            Abweichungen gefunden
          </p>
          <p className="text-caption text-accent-700 dark:text-accent-300 mt-0.5">
            QR-Daten weichen von den gespeicherten Stammdaten ab. Wählen Sie
            Felder aus, die übernommen werden sollen.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {mismatches.map((m) => (
          <label
            key={m.field}
            className="flex items-start gap-3 rounded-md bg-white dark:bg-slate-900 border border-accent-200 dark:border-accent-700 p-3 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={!!checked[m.field]}
              onChange={() => toggleField(m.field, m.qrWert)}
              className="mt-0.5 h-5 w-5 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              aria-label={`${m.label} übernehmen`}
            />
            <div className="flex-1 min-w-0">
              <p className="text-caption font-medium text-slate-700 dark:text-slate-300">
                {m.label}
              </p>
              <div className="mt-1 space-y-0.5">
                <p className="text-caption text-slate-500 dark:text-slate-400">
                  Aktuell:{" "}
                  <span className="text-slate-700 dark:text-slate-300">
                    {m.aktuellerWert}
                  </span>
                </p>
                <p className="text-caption text-success-700 dark:text-success-400">
                  QR: <span className="font-medium">{m.qrWert}</span>
                </p>
              </div>
            </div>
          </label>
        ))}
      </div>
    </div>
  );
};

DataMismatchAlert.displayName = "DataMismatchAlert";

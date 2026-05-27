"use client";

import { AlertTriangle } from "@/components/icons/lucide-compat";
import { useState } from "react";
import { Button } from "../atoms/Button";

interface ExportGateProps {
  onConfirm: () => void;
  onCancel: () => void;
}

export function ExportGate({ onConfirm, onCancel }: ExportGateProps) {
  const [checked, setChecked] = useState(false);

  return (
    <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-6 mb-6">
      <div className="flex items-start mb-4">
        <AlertTriangle className="h-6 w-6 text-amber-500 mr-3 flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="font-semibold text-amber-900 dark:text-amber-100 mb-2">
            Export-Bestätigung erforderlich
          </h3>
          <p className="text-sm text-amber-800 dark:text-amber-200 mb-3">
            Bitte bestätigen Sie vor dem Export:
          </p>
          <label className="flex items-start cursor-pointer">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-1 mr-3 h-4 w-4 text-primary-500 border-amber-300 rounded focus:ring-primary-500"
            />
            <span className="text-sm text-amber-900 dark:text-amber-100">
              Ich bestätige, dass dieses Fahrtenbuch <strong>NICHT Finanzamt-konform</strong> ist
              und <strong>keinen GoBD-zertifizierten Manipulationsschutz</strong> enthält.
            </span>
          </label>
        </div>
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={onCancel} className="flex-1">
          Abbrechen
        </Button>
        <Button variant="primary" onClick={onConfirm} disabled={!checked} className="flex-1">
          Exportieren
        </Button>
      </div>
    </div>
  );
}

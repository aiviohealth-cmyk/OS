"use client";

import type React from "react";
import { useState } from "react";
import { Button } from "../atoms/Button";
import type {
  EntityType,
  ImportRow,
  ImportSession,
} from "@/hooks/useImportSession";
import { useImportRows } from "@/hooks/useImportSession";

interface KostentraegerOption {
  id: string;
  name: string;
}

interface ValidationReviewProps {
  entityType: EntityType;
  importId: string;
  session: ImportSession | null;
  isConfirming: boolean;
  isCancelling: boolean;
  confirmError: Error | null;
  onConfirm: (kostentraegerId?: string) => void;
  onCancel: () => void;
}

const PAGE_SIZE = 20;

function StatusBadge({ status }: { status: ImportRow["status"] }) {
  if (status === "ok") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300">
        OK
      </span>
    );
  }
  if (status === "error") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-300">
        Fehler
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300">
      Duplikat
    </span>
  );
}

export const ValidationReview: React.FC<ValidationReviewProps> = ({
  entityType,
  importId,
  session,
  isConfirming,
  isCancelling,
  confirmError,
  onConfirm,
  onCancel,
}) => {
  const [page, setPage] = useState(1);
  const [kostentraegerId, setKostentraegerId] = useState("");
  const [kostentraegerOptions] = useState<KostentraegerOption[]>([]);

  const { data, isLoading } = useImportRows(
    entityType,
    importId,
    page,
    PAGE_SIZE,
  );

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 1;

  const handleConfirm = () => {
    if (entityType === "patients" && kostentraegerId) {
      onConfirm(kostentraegerId);
    } else {
      onConfirm();
    }
  };

  return (
    <div className="space-y-4">
      {/* Summary stats */}
      {session && (
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-100 dark:border-green-800 px-3 py-2 text-center">
            <p className="text-h3 font-bold text-green-700 dark:text-green-300">
              {session.validRows}
            </p>
            <p className="text-caption text-green-600 dark:text-green-400">
              OK
            </p>
          </div>
          <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 px-3 py-2 text-center">
            <p className="text-h3 font-bold text-red-700 dark:text-red-300">
              {session.errorRows}
            </p>
            <p className="text-caption text-red-600 dark:text-red-400">
              Fehler
            </p>
          </div>
          <div className="rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-100 dark:border-yellow-800 px-3 py-2 text-center">
            <p className="text-h3 font-bold text-yellow-700 dark:text-yellow-300">
              {session.skippedRows}
            </p>
            <p className="text-caption text-yellow-600 dark:text-yellow-400">
              Duplikate
            </p>
          </div>
        </div>
      )}

      {/* Kostenträger selector (patients only) */}
      {entityType === "patients" && (
        <div>
          <label
            htmlFor="kostentraeger-select"
            className="block text-caption font-medium text-slate-700 dark:text-slate-300 mb-1"
          >
            Kostenträger (Standardwert für Import)
          </label>
          {kostentraegerOptions.length > 0 ? (
            <select
              id="kostentraeger-select"
              value={kostentraegerId}
              onChange={(e) => setKostentraegerId(e.target.value)}
              className="w-full rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-body text-slate-900 dark:text-slate-50 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">— kein Standard —</option>
              {kostentraegerOptions.map((kt) => (
                <option key={kt.id} value={kt.id}>
                  {kt.name}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-caption text-slate-500 dark:text-slate-400 italic">
              Kostenträger werden aus der Spalten-Zuordnung übernommen
            </p>
          )}
        </div>
      )}

      {/* Row table */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-[auto_1fr_1fr] gap-0 bg-slate-100 dark:bg-slate-800 px-3 py-2">
          <p className="text-caption font-semibold text-slate-700 dark:text-slate-300 w-12">
            #
          </p>
          <p className="text-caption font-semibold text-slate-700 dark:text-slate-300">
            Name
          </p>
          <p className="text-caption font-semibold text-slate-700 dark:text-slate-300">
            Status
          </p>
        </div>

        {/* Rows */}
        {isLoading ? (
          <div className="px-4 py-6 text-center">
            <p className="text-body text-slate-500 dark:text-slate-400">
              Wird geladen…
            </p>
          </div>
        ) : data?.rows && data.rows.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-700/50 max-h-72 overflow-y-auto">
            {data.rows.map((row) => (
              <div key={row.rowIndex}>
                <div className="grid grid-cols-[auto_1fr_1fr] gap-2 items-start px-3 py-2 bg-white dark:bg-slate-800/30">
                  <p className="text-caption text-slate-400 dark:text-slate-500 w-12 pt-0.5">
                    {row.rowIndex}
                  </p>
                  <div className="min-w-0">
                    <p className="text-body text-slate-800 dark:text-slate-200 truncate">
                      {[row.data.firstName, row.data.lastName]
                        .filter(Boolean)
                        .join(" ") || "—"}
                    </p>
                    {row.status === "skipped" && row.duplicateOf && (
                      <p className="text-caption text-yellow-600 dark:text-yellow-400 mt-0.5">
                        Duplikat von #{row.duplicateOf}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={row.status} />
                </div>

                {/* Inline field errors */}
                {row.errors && Object.keys(row.errors).length > 0 && (
                  <div className="px-3 pb-2 bg-red-50/50 dark:bg-red-900/10">
                    {Object.entries(row.errors).map(([field, msg]) => (
                      <p
                        key={field}
                        className="text-caption text-red-600 dark:text-red-400"
                      >
                        <span className="font-medium">{field}:</span> {msg}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="px-4 py-6 text-center">
            <p className="text-body text-slate-500 dark:text-slate-400">
              Keine Daten vorhanden
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            ← Zurück
          </Button>
          <p className="text-caption text-slate-600 dark:text-slate-400">
            Seite {page} / {totalPages}
          </p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Weiter →
          </Button>
        </div>
      )}

      {confirmError && (
        <p
          role="alert"
          className="text-caption text-error-600 dark:text-error-400 px-1"
        >
          {confirmError.message}
        </p>
      )}

      {/* Action buttons */}
      <div className="flex gap-3">
        <Button
          type="button"
          variant="danger"
          onClick={onCancel}
          disabled={isConfirming || isCancelling}
          isLoading={isCancelling}
        >
          Abbrechen
        </Button>
        <Button
          type="button"
          isLoading={isConfirming}
          disabled={isCancelling}
          fullWidth
          onClick={handleConfirm}
        >
          Jetzt importieren
        </Button>
      </div>
    </div>
  );
};

ValidationReview.displayName = "ValidationReview";

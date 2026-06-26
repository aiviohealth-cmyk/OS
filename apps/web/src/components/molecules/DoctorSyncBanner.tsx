"use client";

import { useDoctorSync } from "@/hooks/useDoctorSync";
import { useCallback, useState } from "react";

export function DoctorSyncBanner() {
  const { syncSummary, isLoading, applySync, isSyncing } = useDoctorSync();
  const [isApplying, setIsApplying] = useState(false);

  const handleSync = useCallback(
    async (doctorId: string) => {
      setIsApplying(true);
      await applySync(doctorId);
      setIsApplying(false);
    },
    [applySync]
  );

  if (isLoading) return null;
  if (!syncSummary || syncSummary.outOfSyncCount === 0) return null;

  const { outOfSyncCount } = syncSummary;

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-md p-3 mb-4">
      <div className="flex items-start gap-3">
        <svg
          className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
        <div className="flex-1">
          <p className="text-sm font-medium text-amber-900">
            {outOfSyncCount} {outOfSyncCount === 1 ? "Arzt" : "Ärzte"} mit veralteten Daten
          </p>
          <p className="text-sm text-amber-700 mt-1">
            Adressdaten im zentralen Verzeichnis wurden aktualisiert. Synchronisieren Sie die Daten,
            um Inkonsistenzen zu vermeiden.
          </p>
        </div>
      </div>
    </div>
  );
}

interface DoctorSyncInlineBannerProps {
  doctorId: string;
  onSyncComplete?: () => void;
}

export function DoctorSyncInlineBanner({ doctorId, onSyncComplete }: DoctorSyncInlineBannerProps) {
  const { fetchSyncDiff, applySync, isSyncing, doctorDiff } = useDoctorSync();
  const [diff, setDiff] = useState<{
    inSync: boolean;
    diff: Array<{ field: string; tenantValue: string | null; directoryValue: string | null }>;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadDiff = useCallback(async () => {
    setIsLoading(true);
    const result = await fetchSyncDiff(doctorId);
    setDiff(result);
    setIsLoading(false);
  }, [doctorId, fetchSyncDiff]);

  const [isApplying, setIsApplying] = useState(false);

  const handleSync = useCallback(async () => {
    setIsApplying(true);
    const success = await applySync(doctorId);
    setIsApplying(false);
    if (success && onSyncComplete) {
      onSyncComplete();
    }
  }, [applySync, doctorId, onSyncComplete]);

  if (isLoading) {
    return (
      <div className="mt-2 p-3 bg-gray-50 rounded-md border border-gray-200">
        <div className="animate-pulse h-4 bg-gray-200 rounded w-3/4" />
      </div>
    );
  }

  if (!diff) {
    return null;
  }

  if (diff.inSync) {
    return null;
  }

  const fieldLabels: Record<string, string> = {
    strasse: "Straße",
    plz: "PLZ",
    ort: "Ort",
    vorname: "Vorname",
    nachname: "Nachname",
  };

  return (
    <div className="mt-2 p-3 bg-amber-50 rounded-md border border-amber-200">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <svg
            className="w-4 h-4 text-amber-600 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <p className="text-sm font-medium text-amber-900">Daten im Verzeichnis aktualisiert</p>
        </div>
        <button
          type="button"
          onClick={handleSync}
          disabled={isSyncing || isApplying}
          className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSyncing || isApplying ? (
            <>
              <svg
                className="animate-spin -ml-1 mr-1.5 h-3 w-3 text-white"
                fill="none"
                viewBox="0 0 24 24"
                role="img"
                aria-label="Loading"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Synchronisiere...
            </>
          ) : (
            "Synchronisieren"
          )}
        </button>
      </div>

      <div className="text-xs text-amber-800">
        <p className="font-medium mb-1">Geänderte Felder:</p>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-amber-200">
              <th className="text-left py-1 pr-2">Feld</th>
              <th className="text-left py-1 pr-2">Aktuell</th>
              <th className="text-left py-1">Verzeichnis</th>
            </tr>
          </thead>
          <tbody>
            {diff.diff.map((item) => (
              <tr key={item.field} className="border-b border-amber-100 last:border-0">
                <td className="py-1.5 pr-2 font-medium">{fieldLabels[item.field] || item.field}</td>
                <td className="py-1.5 pr-2 text-gray-600">{item.tenantValue || "—"}</td>
                <td className="py-1.5 text-amber-900 font-medium">{item.directoryValue || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

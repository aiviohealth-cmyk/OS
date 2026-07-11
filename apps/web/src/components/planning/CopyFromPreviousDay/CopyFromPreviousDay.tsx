"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { useState } from "react";
import { apiClient } from "@/lib/api/client";
import { useQueryClient } from "@tanstack/react-query";

interface InvalidVisit {
  visitId: string;
  patientName: string;
  reason: "patient_inactive" | "visit_inactive" | "service_inactive";
}

interface CopiedTourResult {
  tourId: string;
  nurseName: string;
  totalVisits: number;
  invalidVisits: InvalidVisit[];
}

interface CopyFromPreviousDayProps {
  currentDateString: string;
  onCopySuccess: () => void;
}

const reasonLabel: Record<InvalidVisit["reason"], string> = {
  patient_inactive: "Klient inaktiv",
  visit_inactive: "Einsatz nicht mehr gueltig",
  service_inactive: "Leistungsplan abgelaufen",
};

export function CopyFromPreviousDay({
  currentDateString,
  onCopySuccess,
}: CopyFromPreviousDayProps) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isValidationOpen, setIsValidationOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedTours, setCopiedTours] = useState<CopiedTourResult[]>([]);
  const queryClient = useQueryClient();

  const sourceDate = new Date(currentDateString);
  sourceDate.setDate(sourceDate.getDate() - 1);
  const formattedSourceDate = sourceDate.toISOString().split("T")[0] as string;

  const handleCopy = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.post<{ copiedTours: CopiedTourResult[] }>(
        "/v1/planning/copy-from-date",
        { targetDate: currentDateString, sourceDate: formattedSourceDate }
      );
      setCopiedTours(response.copiedTours);
      setIsConfirmOpen(false);
      const hasInvalid = response.copiedTours.some((t) => t.invalidVisits.length > 0);
      if (hasInvalid) {
        setIsValidationOpen(true);
      } else {
        await queryClient.invalidateQueries({ queryKey: ["tours"] });
        await queryClient.invalidateQueries({ queryKey: ["unplannedVisits"] });
        onCopySuccess();
      }
    } catch (err) {
      console.error("Kopieren fehlgeschlagen:", err);
      setIsConfirmOpen(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmValidation = async () => {
    await queryClient.invalidateQueries({ queryKey: ["tours"] });
    await queryClient.invalidateQueries({ queryKey: ["unplannedVisits"] });
    onCopySuccess();
    setIsValidationOpen(false);
  };

  const totalInvalid = copiedTours.reduce((sum, t) => sum + t.invalidVisits.length, 0);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsConfirmOpen(true)}
        disabled={isLoading}
        className="flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
        aria-label="Touren vom Vortag kopieren"
      >
        Aus Vortag
      </button>
      {isConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <BackdropOverlay onClick={() => setIsConfirmOpen(false)} />
          <div className="relative z-10 w-full max-w-md rounded-xl bg-white dark:bg-slate-900 shadow-xl p-6">
            <h3 className="text-lg font-semibold mb-3">Touren kopieren</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
              Touren vom {formattedSourceDate} in den Plan vom {currentDateString} kopieren?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="flex-1 px-4 py-2 text-sm font-medium rounded-md border border-slate-300 dark:border-slate-600 transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleCopy}
                disabled={isLoading}
                className="flex-1 px-4 py-2 text-sm font-medium rounded-md bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 transition-colors"
              >
                {isLoading ? "Kopiere..." : "Kopieren"}
              </button>
            </div>
          </div>
        </div>
      )}
      {isValidationOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <BackdropOverlay onClick={() => setIsValidationOpen(false)} />
          <div className="relative z-10 w-full max-w-md rounded-xl bg-white dark:bg-slate-900 shadow-xl p-6">
            <div className="flex items-start gap-3 mb-4">
              <span className="text-amber-500 text-xl">!</span>
              <h3 className="text-base font-semibold">
                {totalInvalid} Einsatz{totalInvalid !== 1 ? "e" : ""} koennen nicht uebernommen
                werden
              </h3>
            </div>
            <ul className="space-y-1.5 mb-6 max-h-48 overflow-y-auto text-sm text-slate-600 dark:text-slate-300">
              {copiedTours.flatMap((t) =>
                t.invalidVisits.map((v) => (
                  <li key={v.visitId} className="flex gap-2">
                    <span className="shrink-0 text-amber-500">-</span>
                    <span>
                      {v.patientName} — {reasonLabel[v.reason]}
                    </span>
                  </li>
                ))
              )}
            </ul>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsValidationOpen(false)}
                className="flex-1 px-4 py-2 text-sm font-medium rounded-md border border-slate-300 dark:border-slate-600 transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleConfirmValidation}
                className="flex-1 px-4 py-2 text-sm font-medium rounded-md bg-primary-600 text-white hover:bg-primary-700 transition-colors"
              >
                Trotzdem kopieren + ungueltige entfernen
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

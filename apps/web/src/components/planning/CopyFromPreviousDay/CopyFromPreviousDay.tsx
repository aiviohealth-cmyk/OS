"use client";

import { useState } from "react";
import { apiClient } from "@/lib/api/client";
import { useQueryClient } from "@tanstack/react-query";

interface CopiedTourResult {
  tourId: string;
  nurseName: string;
  totalVisits: number;
  invalidVisits: {
    visitId: string;
    patientName: string;
    reason: "visit_inactive" | "service_inactive" | "patient_inactive";
  }[];
}

interface CopyFromPreviousDayProps {
  currentDateString: string;
  onCopySuccess: () => void;
}

export function CopyFromPreviousDay({
  currentDateString,
  onCopySuccess,
}: CopyFromPreviousDayProps) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isValidationOpen, setIsValidationOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedTours, setCopiedTours] = useState<CopiedTourResult[]>([]);
  const queryClient = useQueryClient();

  const targetDate = currentDateString;
  const sourceDate = new Date(currentDateString);
  sourceDate.setDate(sourceDate.getDate() - 1);
  const formattedSourceDate = sourceDate.toISOString().split("T")[0];

  const handleCopy = async () => {
    setIsLoading(true);
    try {
      const response = await apiClient.post<{
        copiedTours: CopiedTourResult[];
      }>("/v1/planning/copy-from-date", {
        targetDate,
        sourceDate: formattedSourceDate,
      });

      setCopiedTours(response.copiedTours);

      if (response.copiedTours.some((tour) => tour.invalidVisits.length > 0)) {
        setIsValidationOpen(true);
      } else {
        // Invalidate queries to trigger refetch
        await queryClient.invalidateQueries({ queryKey: ["tours"] });
        await queryClient.invalidateQueries({ queryKey: ["unplannedVisits"] });
        onCopySuccess();
      }
    } catch (error) {
      console.error("Failed to copy from previous day:", error);
    } finally {
      setIsLoading(false);
      setIsConfirmOpen(false);
    }
  };

  const handleConfirmValidation = async () => {
    // Even with invalid visits, we proceed with the copy
    // The invalid visits will be removed, valid ones kept
    await queryClient.invalidateQueries({ queryKey: ["tours"] });
    await queryClient.invalidateQueries({ queryKey: ["unplannedVisits"] });
    onCopySuccess();
    setIsValidationOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsConfirmOpen(true)}
        disabled={isLoading}
        className="flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        aria-label="Touren vom Vortag kopieren"
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <span className="animate-spin">⏳</span>
            Kopiere...
          </span>
        ) : (
          <>
            <span aria-hidden="true">📋</span>
            <span>Aus Vortag kopieren</span>
          </>
        )}
      </button>

      {/* Confirmation Dialog */}
      {isConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-slate-900 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-50 mb-4">
              Touren kopieren
            </h3>
            <p className="text-slate-600 dark:text-slate-300 mb-6">
              Möchten Sie Touren vom {formattedSourceDate} in den Plan vom{" "}
              {targetDate} kopieren?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="flex-1 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
              >
                Kopieren
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Validation Dialog */}
      {isValidationOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-slate-900 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <div className="flex items-start gap-3 mb-4">
              <span className="text-amber-500 text-lg">⚠</span>
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                  {copiedTours.reduce(
                    (acc, tour) => acc + tour.invalidVisits.length,
                    0,
                  )}{" "}
                  Einsätze können nicht übernommen werden
                </h3>
              </div>
            </div>
            <ul className="space-y-2 mb-6 max-h-60 overflow-y-auto">
              {copiedTours.map((tour) =>
                tour.invalidVisits.map((invalidVisit) => (
                  <li
                    key={invalidVisit.visitId}
                    className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
                  >
                    <span className="text-amber-500 mt-0.5">•</span>
                    <span>
                      {`${invalidVisit.patientName} — ${
                        invalidVisit.reason === "patient_inactive"
                          ? "Klient inaktiv"
                          : invalidVisit.reason === "service_inactive"
                            ? "Leistungsplan abgelaufen"
                            : "Einsatz nicht mehr gültig"
                      }`}
                    </span>
                  </li>
                )),
              )}
            </ul>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsValidationOpen(false)}
                className="flex-1 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleConfirmValidation}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
              >
                Trotzdem kopieren + ungültige entfernen
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

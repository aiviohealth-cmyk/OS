"use client";

import type { PlanningTour } from "@/lib/api/planning";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import type React from "react";
import { TourMetrics } from "./TourMetrics";
import { VisitDragCard } from "./VisitDragCard";

interface WunschzeitenConflict {
  timeWindows: string[];
}

interface TourColumnProps {
  tour: PlanningTour;
  isOver?: boolean;
  conflict?: WunschzeitenConflict;
  onDismissConflict?: () => void;
}

const statusLabel = {
  draft: "Entwurf",
  scheduled: "Geplant",
  in_progress: "Aktiv",
  completed: "Abgeschlossen",
};

export const TourColumn: React.FC<TourColumnProps> = ({ tour, conflict, onDismissConflict }) => {
  const { setNodeRef, isOver } = useDroppable({ id: tour.id });
  const visitIds = tour.visits.map((v) => v.id);

  const warningCount = tour.visits.filter((v) => v.qualificationStatus.status === "warning").length;
  const blockedCount = tour.visits.filter((v) => v.qualificationStatus.status === "blocked").length;

  return (
    <article
      className="flex flex-col rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm min-w-[280px] w-72 shrink-0"
      aria-label={`Tour ${tour.nurseName}`}
    >
      {/* Header */}
      <header className="rounded-t-xl bg-primary-600 dark:bg-primary-800 px-4 py-3 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate">{tour.nurseName}</h3>
            <p className="text-xs text-primary-200 mt-0.5">
              Start {tour.startTime} · {tour.visits.length} Einsätze
            </p>
          </div>
          <span className="shrink-0 rounded bg-primary-500/60 px-2 py-0.5 text-xs font-medium">
            {statusLabel[tour.status]}
          </span>
        </div>

        {(warningCount > 0 || blockedCount > 0) && (
          <div className="mt-2 flex gap-2 text-xs">
            {blockedCount > 0 && (
              <span className="rounded bg-error-500/30 px-1.5 py-0.5 text-error-200">
                ✗ {blockedCount} blockiert
              </span>
            )}
            {warningCount > 0 && (
              <span className="rounded bg-accent-500/30 px-1.5 py-0.5 text-accent-200">
                ⚠ {warningCount} Warnung
              </span>
            )}
          </div>
        )}

        {conflict && (
          <output
            className="mx-2 mt-2 rounded bg-orange-100 dark:bg-orange-900/30 border border-orange-200 dark:border-orange-700 px-3 py-2 block"
            aria-label="Konflikt: mehrere Pflichtzeiten in dieser Tour"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span aria-hidden="true" className="text-sm">
                  ⏰
                </span>
                <span className="text-xs font-medium text-orange-800 dark:text-orange-200">
                  Mehrere Pflichtzeiten
                </span>
              </div>
              {onDismissConflict && (
                <button
                  type="button"
                  onClick={onDismissConflict}
                  className="text-orange-600 hover:text-orange-800 dark:text-orange-400 dark:hover:text-orange-300 text-xs font-medium underline"
                  aria-label="Warnung ausblenden"
                >
                  Ausblenden
                </button>
              )}
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {conflict.timeWindows.map((tw, i) => (
                <span
                  key={tw}
                  className="inline-block rounded bg-orange-200 dark:bg-orange-800/50 px-1.5 py-0.5 text-[10px] font-medium text-orange-900 dark:text-orange-300"
                >
                  {tw}
                </span>
              ))}
            </div>
          </output>
        )}
      </header>

      {/* Visit list drop zone */}
      <div
        ref={setNodeRef}
        className={`flex-1 p-3 space-y-3 min-h-[120px] transition-colors ${
          isOver ? "bg-primary-50 dark:bg-primary-900/20" : "bg-gray-50 dark:bg-gray-800/50"
        }`}
        aria-label={`Einsätze für ${tour.nurseName}. ${tour.visits.length} Einsätze.`}
      >
        <SortableContext items={visitIds} strategy={verticalListSortingStrategy}>
          {tour.visits.length === 0 ? (
            <div
              className={`flex h-20 items-center justify-center rounded-md border-2 border-dashed text-sm text-gray-400 transition-colors ${
                isOver
                  ? "border-primary-400 text-primary-500"
                  : "border-gray-300 dark:border-gray-600"
              }`}
              aria-label="Leere Tour – Einsatz hierher ziehen"
            >
              Einsatz hierher ziehen
            </div>
          ) : (
            tour.visits.map((visit) => (
              <VisitDragCard key={visit.id} data={{ kind: "planned", visit, tourId: tour.id }} />
            ))
          )}
        </SortableContext>
      </div>

      {/* Metrics footer */}
      <TourMetrics metrics={tour.metrics} />
    </article>
  );
};

"use client";

import type React from "react";
<<<<<<< HEAD
import { useState } from "react";
=======
>>>>>>> develop
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { VisitDragCard } from "./VisitDragCard";
import { TourMetrics } from "./TourMetrics";
import type { PlanningTour } from "@/lib/api/planning";
<<<<<<< HEAD
import type { TourRecommendation } from "@/lib/api/planning";
import { getHighestQualification } from "./lib/qualificationUtils";
import { VehicleSelector } from "./VehicleSelector/VehicleSelector";

interface TourColumnProps {
  tour: PlanningTour;
  recommendation?: TourRecommendation;
  isLoadingRecommendation?: boolean;
}

const statusLabel: Record<PlanningTour["status"], string> = {
  draft: "Entwurf",
  scheduled: "Freigegeben",
=======

interface TourColumnProps {
  tour: PlanningTour;
  isOver?: boolean;
}

const statusLabel = {
  draft: "Entwurf",
  scheduled: "Geplant",
>>>>>>> develop
  in_progress: "Aktiv",
  completed: "Abgeschlossen",
};

<<<<<<< HEAD
const statusBadgeClass: Record<PlanningTour["status"], string> = {
  draft: "bg-amber-400/30 text-amber-100 ring-1 ring-amber-400/60",
  scheduled: "bg-emerald-500/30 text-emerald-100 ring-1 ring-emerald-400/60",
  in_progress: "bg-primary-500/60 text-white",
  completed: "bg-slate-500/30 text-slate-200",
};

export const TourColumn: React.FC<TourColumnProps> = ({
  tour,
  recommendation,
  isLoadingRecommendation = false,
}) => {
=======
export const TourColumn: React.FC<TourColumnProps> = ({ tour }) => {
>>>>>>> develop
  const { setNodeRef, isOver } = useDroppable({ id: tour.id });
  const visitIds = tour.visits.map((v) => v.id);

  const warningCount = tour.visits.filter((v) => v.qualificationStatus.status === "warning").length;
  const blockedCount = tour.visits.filter((v) => v.qualificationStatus.status === "blocked").length;

<<<<<<< HEAD
  // Ableiten der benötigten Qualifikationen aus den Einsätzen
  const requiredQuals = [...new Set(tour.visits.flatMap((v) => v.requiredQualifications))];
  const highestQual = getHighestQualification(requiredQuals);

  const isRecommended = recommendation?.recommended === true;
  const hasRecommendation = !!recommendation;

  // Subtle tint intensity for non-top recommendations (score 0-100 → opacity 0.05–0.25)
  const tintOpacity =
    hasRecommendation && !isRecommended ? 0.05 + (recommendation.score / 100) * 0.2 : 0;

  // Vehicle selection
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);

  let articleClass =
    "flex flex-col rounded-xl border bg-white dark:bg-slate-900 shadow-sm min-w-[280px] w-72 shrink-0 transition-all duration-200 relative";

  if (isRecommended) {
    articleClass +=
      " border-amber-400 dark:border-amber-400 ring-2 ring-amber-400/70 shadow-md shadow-amber-200/60 dark:shadow-amber-900/40 scale-[1.01] z-10";
  } else if (hasRecommendation) {
    articleClass += " border-orange-300 dark:border-orange-500/50";
  } else {
    articleClass += " border-slate-200 dark:border-slate-700";
  }

  return (
    <article className={articleClass} aria-label={`Tour ${tour.nurseName}`}>
=======
  return (
    <article
      className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm min-w-[280px] w-72 shrink-0"
      aria-label={`Tour ${tour.nurseName}`}
    >
>>>>>>> develop
      {/* Header */}
      <header className="rounded-t-xl bg-primary-600 dark:bg-primary-800 px-4 py-3 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm truncate">{tour.nurseName}</h3>
            <p className="text-xs text-primary-200 mt-0.5">
              Start {tour.startTime} · {tour.visits.length} Einsätze
            </p>
          </div>
<<<<<<< HEAD
          {highestQual && (
            <div className="flex items-center gap-1">
              <span className="text-xs text-primary-200">[</span>
              <span className="inline-flex items-center gap-1 rounded bg-white/20 px-1.5 py-0.5 text-xs text-white">
                🎓 {highestQual}
              </span>
              <span className="text-xs text-primary-200">]</span>
              {warningCount > 0 && (
                <div className="relative group cursor-default">
                  <span className="ml-1 text-accent-200">⚠ {warningCount}</span>
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute left-0 top-full mt-1.5 z-50 w-64 rounded-lg bg-slate-900 dark:bg-slate-800 px-3 py-2.5 text-xs text-white shadow-xl
                      opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                  >
                    <p className="font-semibold mb-1.5">Tour-Warnungen</p>
                    <ul className="space-y-1">
                      {tour.visits
                        .filter((v) => v.qualificationStatus.status === "warning")
                        .map((v) => (
                          <li key={v.id} className="flex items-start gap-1.5">
                            <span className="shrink-0 w-3 text-center">⚠</span>
                            <span className="text-slate-300">
                              {v.patientName}: {v.qualificationStatus.reasons.join(", ")}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </div>
                </div>
              )}
              <div className="h-4 w-px bg-white/30 mx-1" aria-hidden="true" />
              <VehicleSelector
                tourId={tour.id}
                initialVehicleId={selectedVehicleId}
                onChange={setSelectedVehicleId}
              />
            </div>
          )}
          <div className="flex items-center gap-1.5 shrink-0">
            {tour.shiftSyncStatus === "conflict" && (
              <span
                aria-label="Dienstplan-Konflikt"
                title="Dienstplan-Konflikt"
                className="text-orange-400"
              >
                <svg
                  aria-hidden="true"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 9v3m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                  />
                </svg>
              </span>
            )}
            <span
              className={`rounded px-2 py-0.5 text-xs font-medium ${statusBadgeClass[tour.status]}`}
            >
              {statusLabel[tour.status]}
            </span>
          </div>
=======
          <span className="shrink-0 rounded bg-primary-500/60 px-2 py-0.5 text-xs font-medium">
            {statusLabel[tour.status]}
          </span>
>>>>>>> develop
        </div>

        {(warningCount > 0 || blockedCount > 0) && (
          <div className="mt-2 flex gap-2 text-xs">
            {blockedCount > 0 && (
<<<<<<< HEAD
              <span className="rounded bg-error-500/30 px-1.5 py-0.5 text-error-200 relative group cursor-default">
                ✗ {blockedCount} blockiert
                {tour.visits.some((v) => v.qualificationStatus.status === "blocked") && (
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute left-0 top-full mt-1.5 z-50 w-64 rounded-lg bg-slate-900 dark:bg-slate-800 px-3 py-2.5 text-xs text-white shadow-xl
                        opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                  >
                    <p className="font-semibold mb-1.5">Blockierte Einsätze</p>
                    <ul className="space-y-1">
                      {tour.visits
                        .filter((v) => v.qualificationStatus.status === "blocked")
                        .map((v) => (
                          <li key={v.id} className="flex items-start gap-1.5">
                            <span className="shrink-0 w-3 text-center">✗</span>
                            <span className="text-slate-300">
                              {v.patientName}: {v.qualificationStatus.reasons.join(", ")}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
              </span>
            )}
            {warningCount > 0 && (
              <span className="rounded bg-accent-500/30 px-1.5 py-0.5 text-accent-200 relative group cursor-default">
                ⚠ {warningCount} Warnung
                {tour.visits.some((v) => v.qualificationStatus.status === "warning") && (
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute left-0 top-full mt-1.5 z-50 w-64 rounded-lg bg-slate-900 dark:bg-slate-800 px-3 py-2.5 text-xs text-white shadow-xl
                        opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                  >
                    <p className="font-semibold mb-1.5">Einsätze mit Warnung</p>
                    <ul className="space-y-1">
                      {tour.visits
                        .filter((v) => v.qualificationStatus.status === "warning")
                        .map((v) => (
                          <li key={v.id} className="flex items-start gap-1.5">
                            <span className="shrink-0 w-3 text-center">⚠</span>
                            <span className="text-slate-300">
                              {v.patientName}: {v.qualificationStatus.reasons.join(", ")}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </div>
                )}
=======
              <span className="rounded bg-error-500/30 px-1.5 py-0.5 text-error-200">
                ✗ {blockedCount} blockiert
              </span>
            )}
            {warningCount > 0 && (
              <span className="rounded bg-accent-500/30 px-1.5 py-0.5 text-accent-200">
                ⚠ {warningCount} Warnung
>>>>>>> develop
              </span>
            )}
          </div>
        )}
<<<<<<< HEAD

        {/* AI recommendation badge or skeleton */}
        {isLoadingRecommendation && (
          <div className="mt-2">
            <div className="h-6 w-32 animate-pulse rounded bg-white/20" aria-hidden="true" />
          </div>
        )}

        {!isLoadingRecommendation && hasRecommendation && (
          <div className="mt-2 relative group">
            <button
              type="button"
              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold cursor-default select-none
                ${
                  isRecommended
                    ? "bg-amber-400/90 text-amber-900 ring-1 ring-amber-300"
                    : "bg-white/10 text-white/80 ring-1 ring-white/20"
                }`}
              aria-label={`KI-Empfehlung: ${recommendation.score}%`}
            >
              {isRecommended ? "⭐" : "·"} {isRecommended ? "Empfohlen" : "Möglich"}{" "}
              <span className="opacity-80">{recommendation.score}%</span>
            </button>

            {/* Begründungs-Tooltip */}
            {recommendation.reasons.length > 0 && (
              <div
                role="tooltip"
                className="pointer-events-none absolute left-0 top-full mt-1.5 z-50 w-64 rounded-lg bg-slate-900 dark:bg-slate-800 px-3 py-2.5 text-xs text-white shadow-xl
                  opacity-0 group-hover:opacity-100 transition-opacity duration-150"
              >
                <p className="font-semibold mb-1.5">
                  {isRecommended ? "⭐ Empfohlen" : "· Möglich"} ({recommendation.score}%)
                </p>
                <ul className="space-y-1">
                  {recommendation.reasons.map((r) => (
                    <li key={r.text} className="flex items-start gap-1.5">
                      <span className="shrink-0 w-3 text-center">{r.icon}</span>
                      <span className="text-slate-300">{r.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </header>

      {/* Subtle score tint overlay for non-top recommendations */}
      {hasRecommendation && !isRecommended && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl"
          style={{ backgroundColor: `rgba(249, 115, 22, ${tintOpacity})` }}
        />
      )}

=======
      </header>

>>>>>>> develop
      {/* Visit list drop zone */}
      <div
        ref={setNodeRef}
        className={`flex-1 p-3 space-y-3 min-h-[120px] transition-colors ${
          isOver ? "bg-primary-50 dark:bg-primary-900/20" : "bg-slate-50 dark:bg-slate-800/50"
        }`}
        aria-label={`Einsätze für ${tour.nurseName}. ${tour.visits.length} Einsätze.`}
      >
        <SortableContext items={visitIds} strategy={verticalListSortingStrategy}>
          {tour.visits.length === 0 ? (
            <div
              className={`flex h-20 items-center justify-center rounded-md border-2 border-dashed text-sm text-slate-400 transition-colors ${
                isOver
                  ? "border-primary-400 text-primary-500"
                  : "border-slate-300 dark:border-slate-600"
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

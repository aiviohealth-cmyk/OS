"use client";

import type React from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { VisitDragCard } from "./VisitDragCard";
import type { UnplannedVisit, PlanningTour } from "@/lib/api/planning";

const UNPLANNED_CONTAINER_ID = "unplanned";

interface UnplannedPanelProps {
  visits: UnplannedVisit[];
  tours: PlanningTour[];
  onAssignToTour: (visitId: string, tourId: string) => void;
  isLoading: boolean;
}

export const UnplannedPanel: React.FC<UnplannedPanelProps> = ({
  visits,
  tours,
  onAssignToTour,
  isLoading,
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: UNPLANNED_CONTAINER_ID });
  const visitIds = visits.map((v) => v.id);
  const tourOptions = tours.map((t) => ({ id: t.id, nurseName: t.nurseName }));

  return (
    <aside
      className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm w-full md:w-72 shrink-0"
      aria-label="Nicht verplante Einsätze"
    >
      <header className="rounded-t-xl bg-slate-700 dark:bg-slate-800 px-4 py-3 text-white">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-sm">Nicht verplant</h2>
          <span className="rounded-full bg-slate-500 px-2.5 py-0.5 text-xs font-bold tabular-nums">
            {visits.length}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-300">Einsätze in Tour ziehen</p>
      </header>

      <div
        ref={setNodeRef}
        className={`flex-1 p-3 space-y-3 overflow-y-auto transition-colors ${
          isOver
            ? "bg-primary-50 dark:bg-primary-900/20"
            : "bg-slate-50 dark:bg-slate-800/50"
        }`}
        style={{ maxHeight: "calc(100vh - 280px)", minHeight: 120 }}
      >
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-md bg-slate-200 dark:bg-slate-700"
              />
            ))}
          </div>
        ) : visits.length === 0 ? (
          <div className="flex h-20 items-center justify-center text-sm text-slate-400">
            Alle Einsätze verplant ✓
          </div>
        ) : (
          <SortableContext
            items={visitIds}
            strategy={verticalListSortingStrategy}
          >
            {visits.map((visit) => (
              <VisitDragCard
                key={visit.id}
                data={{ kind: "unplanned", visit }}
                onAssignToTour={(tourId) => onAssignToTour(visit.id, tourId)}
                tourOptions={tourOptions}
              />
            ))}
          </SortableContext>
        )}
      </div>
    </aside>
  );
};

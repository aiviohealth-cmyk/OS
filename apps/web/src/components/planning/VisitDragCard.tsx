"use client";

<<<<<<< HEAD
import type React from "react";
=======
import React from "react";
>>>>>>> develop
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { QualificationBadge } from "./QualificationBadge";
import type { PlanningVisit, UnplannedVisit, QualificationStatus } from "@/lib/api/planning";

type CardData =
  | { kind: "unplanned"; visit: UnplannedVisit }
  | { kind: "planned"; visit: PlanningVisit; tourId: string };

interface VisitDragCardProps {
  data: CardData;
  overlay?: boolean;
  onAssignToTour?: (tourId: string) => void;
  tourOptions?: { id: string; nurseName: string }[];
}

function defaultQualStatus(): QualificationStatus {
  return { status: "ok", reasons: [] };
}

<<<<<<< HEAD
export function VisitDragCard({
  data,
  overlay = false,
  onAssignToTour,
  tourOptions,
}: VisitDragCardProps) {
  const visit = data.visit;
  const visitId = visit.id;
  const qualStatus = data.kind === "planned" ? data.visit.qualificationStatus : defaultQualStatus();

  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: visitId,
    data: {
      containerId: data.kind === "planned" ? data.tourId : "unplanned",
      kind: data.kind,
      visit,
    },
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const borderColor =
    qualStatus.status === "ok"
      ? "border-l-success-500"
      : qualStatus.status === "warning"
        ? "border-l-accent-500"
        : "border-l-error-500";

  return (
    <div
      ref={setNodeRef}
      style={overlay ? undefined : style}
      className={`
        relative rounded-md border border-slate-200 dark:border-slate-700
        bg-white dark:bg-slate-900
        border-l-4 ${borderColor}
        shadow-sm
        ${overlay ? "shadow-lg rotate-1 scale-105" : "hover:shadow-md"}
        ${isDragging ? "cursor-grabbing" : "cursor-grab"}
        select-none
      `}
      {...attributes}
      {...listeners}
      aria-label={`Einsatz: ${visit.patientName}, ${visit.durationMin} Min. Zum Verschieben drücken und ziehen.`}
    >
      <div className="p-3">
        <div className="flex items-start justify-between gap-2 mb-1">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-50 leading-tight">
            {visit.patientName}
          </span>
          <QualificationBadge status={qualStatus} compact />
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 leading-snug">
          {visit.scheduledAt} · {visit.durationMin} Min.
          <br />
          {visit.patientAddress}
        </p>

        <div className="flex flex-wrap gap-1">
          {visit.services.map((svc) => (
            <span
              key={svc}
              className="inline-block rounded bg-primary-50 dark:bg-primary-900/20 px-1.5 py-0.5 text-xs text-primary-700 dark:text-primary-300"
            >
              {svc}
            </span>
          ))}
        </div>

        {/* Mobile: tap-to-assign select (hidden on md+) */}
        {onAssignToTour && tourOptions && tourOptions.length > 0 && (
          <div className="mt-3 md:hidden">
            <select
              className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-sm text-slate-700 dark:text-slate-200"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) onAssignToTour(e.target.value);
              }}
              aria-label={`Einsatz ${visit.patientName} einer Tour zuweisen`}
            >
              <option value="" disabled>
                → Tour wählen
              </option>
              {tourOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nurseName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Position indicator for planned visits */}
      {data.kind === "planned" && (
        <div className="absolute -left-3 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-500">
          {data.visit.position + 1}
        </div>
      )}
    </div>
  );
}
=======
export const VisitDragCard = React.forwardRef<HTMLDivElement, VisitDragCardProps>(
  ({ data, overlay = false, onAssignToTour, tourOptions }, _ref) => {
    const visit = data.visit;
    const visitId = visit.id;
    const qualStatus =
      data.kind === "planned" ? data.visit.qualificationStatus : defaultQualStatus();

    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
      id: visitId,
      data: {
        containerId: data.kind === "planned" ? data.tourId : "unplanned",
        kind: data.kind,
        visit,
      },
    });

    const style: React.CSSProperties = {
      transform: CSS.Transform.toString(transform),
      transition,
      opacity: isDragging ? 0.4 : 1,
    };

    const borderColor =
      qualStatus.status === "ok"
        ? "border-l-success-500"
        : qualStatus.status === "warning"
          ? "border-l-accent-500"
          : "border-l-error-500";

    return (
      <div
        ref={setNodeRef}
        style={overlay ? undefined : style}
        className={`
          relative rounded-md border border-slate-200 dark:border-slate-700
          bg-white dark:bg-slate-900
          border-l-4 ${borderColor}
          shadow-sm
          ${overlay ? "shadow-lg rotate-1 scale-105" : "hover:shadow-md"}
          ${isDragging ? "cursor-grabbing" : "cursor-grab"}
          select-none
        `}
        {...attributes}
        {...listeners}
        aria-label={`Einsatz: ${visit.patientName}, ${visit.durationMin} Min. Zum Verschieben drücken und ziehen.`}
      >
        <div className="p-3">
          <div className="flex items-start justify-between gap-2 mb-1">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-50 leading-tight">
              {visit.patientName}
            </span>
            <QualificationBadge status={qualStatus} compact />
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 leading-snug">
            {visit.scheduledAt} · {visit.durationMin} Min.
            <br />
            {visit.patientAddress}
          </p>

          <div className="flex flex-wrap gap-1">
            {visit.services.map((svc) => (
              <span
                key={svc}
                className="inline-block rounded bg-primary-50 dark:bg-primary-900/20 px-1.5 py-0.5 text-xs text-primary-700 dark:text-primary-300"
              >
                {svc}
              </span>
            ))}
          </div>

          {/* Mobile: tap-to-assign select (hidden on md+) */}
          {onAssignToTour && tourOptions && tourOptions.length > 0 && (
            <div className="mt-3 md:hidden">
              <select
                className="w-full rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 text-sm text-slate-700 dark:text-slate-200"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) onAssignToTour(e.target.value);
                }}
                aria-label={`Einsatz ${visit.patientName} einer Tour zuweisen`}
              >
                <option value="" disabled>
                  → Tour wählen
                </option>
                {tourOptions.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nurseName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Position indicator for planned visits */}
        {data.kind === "planned" && (
          <div className="absolute -left-3 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-500">
            {data.visit.position + 1}
          </div>
        )}
      </div>
    );
  }
);

VisitDragCard.displayName = "VisitDragCard";
>>>>>>> develop

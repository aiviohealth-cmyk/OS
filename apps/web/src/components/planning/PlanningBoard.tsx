"use client";

<<<<<<< HEAD
import React, { useState, useCallback, useRef, useEffect } from "react";
=======
import React, { useState, useCallback } from "react";
>>>>>>> develop
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates, arrayMove } from "@dnd-kit/sortable";
import { usePlanningBoard } from "@/hooks/usePlanningBoard";
<<<<<<< HEAD
import { usePlanningVersions } from "@/hooks/usePlanningVersions";
=======
>>>>>>> develop
import { UnplannedPanel } from "./UnplannedPanel";
import { TourColumn } from "./TourColumn";
import { VisitDragCard } from "./VisitDragCard";
import { NewTourDialog } from "./NewTourDialog";
import { QualificationBadge } from "./QualificationBadge";
<<<<<<< HEAD
import { VersionSelectorBar } from "./VersionSelectorBar";
import { DraftBanner } from "./DraftBanner";
import { PublishDraftButton } from "./PublishDraftButton";
import { CompareView } from "./CompareView";
import { CopyFromPreviousDay } from "./CopyFromPreviousDay/CopyFromPreviousDay";
import { DateRangePicker } from "@/components/ui/DateRangePicker";
=======
>>>>>>> develop
import type { PlanningTour, UnplannedVisit, QualificationStatus } from "@/lib/api/planning";

const UNPLANNED_ID = "unplanned";

interface ActiveDragData {
  visit: UnplannedVisit | PlanningTour["visits"][0];
  containerId: string;
  kind: "unplanned" | "planned";
}

interface WarningDialog {
  visitId: string;
  tourId: string;
  qualStatus: QualificationStatus;
}

export function PlanningBoard() {
<<<<<<< HEAD
  const today = new Date().toISOString().split("T")[0]!;
  const [selectedDate, setSelectedDate] = useState({ from: today, to: today });
  // Initialize to this week on first load
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentionally runs once on today change to seed the week range
  useEffect(() => {
    if (selectedDate.from === today && selectedDate.to === today) {
      const thisWeekStart = new Date();
      thisWeekStart.setDate(thisWeekStart.getDate() - thisWeekStart.getDay());
      const thisWeekEnd = new Date(thisWeekStart);
      thisWeekEnd.setDate(thisWeekEnd.getDate() + 6);
      setSelectedDate({
        from: thisWeekStart.toISOString().split("T")[0]!,
        to: thisWeekEnd.toISOString().split("T")[0]!,
      });
    }
  }, [today]);
  const [showNewTour, setShowNewTour] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [warningDialog, setWarningDialog] = useState<WarningDialog | null>(null);
  const warningDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = warningDialogRef.current;
    if (!dialog) return;
    if (warningDialog) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [warningDialog]);

  const {
    snapshots,
    selectedId: selectedSnapshotId,
    setSelectedId: setSelectedSnapshotId,
    selectedSnapshot,
    isLoading: versionsLoading,
    refresh: refreshSnapshots,
  } = usePlanningVersions(selectedDate.from);
=======
  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);
  const [showNewTour, setShowNewTour] = useState(false);
  const [warningDialog, setWarningDialog] = useState<WarningDialog | null>(null);
>>>>>>> develop

  const {
    tours,
    unplannedVisits,
    isLoading,
    activeVisitId,
<<<<<<< HEAD
    recommendations,
    isLoadingRecommendations,
    onDragStart: boardDragStart,
    onDragEnd: boardDragEnd,
    assignVisit,
    unassignVisit,
    moveVisit,
    reorderVisits,
    createTour,
    refetch: toursRefetch,
  } = usePlanningBoard(selectedDate.from);

  const isDraft = selectedSnapshot?.status === "draft" || (!selectedSnapshot && true);
  const publishedSnapshot = [...snapshots].reverse().find((s) => s.status === "published") ?? null;

  const handlePublished = useCallback(() => {
    refreshSnapshots();
  }, [refreshSnapshots]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 400, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
=======
    setActiveVisitId,
    assignVisit,
    unassignVisit,
    reorderVisits,
    createTour,
  } = usePlanningBoard(selectedDate);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 400, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
>>>>>>> develop
  );

  const findContainerId = useCallback(
    (visitId: string): string => {
      if (unplannedVisits.find((v) => v.id === visitId)) return UNPLANNED_ID;
      const tour = tours.find((t) => t.visits.find((v) => v.id === visitId));
      return tour?.id ?? UNPLANNED_ID;
    },
    [tours, unplannedVisits]
  );

  const getActiveDragData = useCallback(
    (visitId: string): ActiveDragData | null => {
      const unplanned = unplannedVisits.find((v) => v.id === visitId);
<<<<<<< HEAD
      if (unplanned) return { visit: unplanned, containerId: UNPLANNED_ID, kind: "unplanned" };
=======
      if (unplanned)
        return {
          visit: unplanned,
          containerId: UNPLANNED_ID,
          kind: "unplanned",
        };
>>>>>>> develop

      for (const tour of tours) {
        const planned = tour.visits.find((v) => v.id === visitId);
        if (planned) return { visit: planned, containerId: tour.id, kind: "planned" };
      }

      return null;
    },
    [tours, unplannedVisits]
  );

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
<<<<<<< HEAD
      boardDragStart(String(event.active.id));
    },
    [boardDragStart]
=======
      setActiveVisitId(String(event.active.id));
    },
    [setActiveVisitId]
>>>>>>> develop
  );

  const handleDragOver = useCallback((_event: DragOverEvent) => {
    // Visual-only cross-container indicator; actual state updated on dragEnd
  }, []);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
<<<<<<< HEAD
      boardDragEnd();
=======
      setActiveVisitId(null);
>>>>>>> develop
      const { active, over } = event;
      if (!over) return;

      const visitId = String(active.id);
      const overId = String(over.id);

      const fromContainerId = findContainerId(visitId);

      // Determine target container: could be a tour id, 'unplanned', or another visit id
      let toContainerId = overId;
      if (overId !== UNPLANNED_ID) {
        const tourById = tours.find((t) => t.id === overId);
        if (!tourById) {
          // overId is a visit id — find its container
          toContainerId = findContainerId(overId);
        }
      }

      if (fromContainerId === toContainerId) {
        // Reorder within same container
        if (fromContainerId === UNPLANNED_ID) return; // no reorder for unplanned

        const tour = tours.find((t) => t.id === fromContainerId);
        if (!tour) return;

        const oldIndex = tour.visits.findIndex((v) => v.id === visitId);
        const newIndex = tour.visits.findIndex((v) => v.id === overId);
        if (oldIndex === newIndex || newIndex === -1) return;

        const newOrder = arrayMove(
          tour.visits.map((v) => v.id),
          oldIndex,
          newIndex
        );
        await reorderVisits(fromContainerId, newOrder);
        return;
      }

      // Cross-container move
      if (fromContainerId !== UNPLANNED_ID && toContainerId === UNPLANNED_ID) {
        await unassignVisit(visitId, fromContainerId);
        return;
      }

<<<<<<< HEAD
      // Tour → Different Tour
      if (fromContainerId !== UNPLANNED_ID && toContainerId !== UNPLANNED_ID) {
        const qualStatus = await moveVisit(visitId, fromContainerId, toContainerId);
        if (qualStatus.status === "blocked") {
          await unassignVisit(visitId, toContainerId);
          setWarningDialog({ visitId, tourId: toContainerId, qualStatus });
        } else if (qualStatus.status === "warning") {
          setWarningDialog({ visitId, tourId: toContainerId, qualStatus });
        }
        return;
      }

      // Unplanned → Tour
=======
>>>>>>> develop
      if (toContainerId !== UNPLANNED_ID) {
        const qualStatus = await assignVisit(visitId, toContainerId);

        if (qualStatus.status === "blocked") {
          await unassignVisit(visitId, toContainerId);
          setWarningDialog({ visitId, tourId: toContainerId, qualStatus });
        } else if (qualStatus.status === "warning") {
          setWarningDialog({ visitId, tourId: toContainerId, qualStatus });
        }
      }
    },
<<<<<<< HEAD
    [findContainerId, tours, assignVisit, unassignVisit, moveVisit, reorderVisits, boardDragEnd]
=======
    [findContainerId, tours, assignVisit, unassignVisit, reorderVisits, setActiveVisitId]
>>>>>>> develop
  );

  const activeDragData = activeVisitId ? getActiveDragData(activeVisitId) : null;

<<<<<<< HEAD
  const formattedDate = new Date(`${selectedDate.from}T00:00:00`).toLocaleDateString("de-DE", {
=======
  const formattedDate = new Date(`${selectedDate}T00:00:00`).toLocaleDateString("de-DE", {
>>>>>>> develop
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

<<<<<<< HEAD
  const handleCopySuccess = () => {
    toursRefetch();
  };

=======
>>>>>>> develop
  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <header className="shrink-0 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 md:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-50">Tourenplanung</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
<<<<<<< HEAD
              {unplannedVisits.length} Einsätze offen
=======
              {formattedDate} · {unplannedVisits.length} Einsätze offen
>>>>>>> develop
            </p>
          </div>

          <div className="flex items-center gap-2">
<<<<<<< HEAD
            <DateRangePicker value={selectedDate} onChange={setSelectedDate} />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                {selectedDate.from === selectedDate.to
                  ? formattedDate
                  : `${new Date(selectedDate.from).toLocaleDateString("de-DE")} – ${new Date(selectedDate.to).toLocaleDateString("de-DE")}`}
              </p>
            </div>
            {isDraft && publishedSnapshot && (
              <button
                type="button"
                onClick={() => setShowCompare(true)}
                className="hidden sm:flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                aria-label="Entwurf mit letzter Freigabe vergleichen"
              >
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2z"
                  />
                </svg>
                Vergleichen
              </button>
            )}
            <PublishDraftButton
              snapshot={selectedSnapshot}
              publishedSnapshot={publishedSnapshot}
              onPublished={handlePublished}
            />
            <CopyFromPreviousDay
              currentDateString={selectedDate.from}
              onCopySuccess={handleCopySuccess}
=======
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              aria-label="Planungsdatum wählen"
>>>>>>> develop
            />
            <button
              type="button"
              onClick={() => setShowNewTour(true)}
              className="flex items-center gap-1.5 rounded-md bg-primary-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
              aria-label="Neue Tour anlegen"
            >
              <span aria-hidden="true">+</span>
              <span className="hidden sm:inline">Neue Tour</span>
            </button>
          </div>
        </div>
      </header>

<<<<<<< HEAD
      {/* Version selector */}
      <VersionSelectorBar
        snapshots={snapshots}
        selectedId={selectedSnapshotId}
        onSelect={setSelectedSnapshotId}
        isLoading={versionsLoading}
      />

      {/* Draft mode banner */}
      {isDraft && (
        <DraftBanner
          endActions={
            publishedSnapshot ? (
              <button
                type="button"
                onClick={() => setShowCompare(true)}
                className="shrink-0 text-xs font-medium text-amber-700 underline-offset-2 hover:underline dark:text-amber-300 sm:hidden"
              >
                Vergleichen
              </button>
            ) : undefined
          }
        />
      )}

      {/* Date tab bar for multi-day range */}
      {selectedDate.from !== selectedDate.to && (
        <div className="shrink-0 flex overflow-x-auto gap-1.5 px-4 md:px-6 py-2 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
          {Array.from(
            {
              length:
                Math.floor(
                  (new Date(selectedDate.to).getTime() - new Date(selectedDate.from).getTime()) /
                    (1000 * 60 * 60 * 24)
                ) + 1,
            },
            (_, i) => {
              const date = new Date(`${selectedDate.from}T00:00:00`);
              date.setDate(date.getDate() + i);
              const dateString = date.toISOString().split("T")[0]!;
              const isActive = selectedDate.from === dateString && selectedDate.to === dateString;
              return (
                <button
                  key={dateString}
                  type="button"
                  onClick={() => setSelectedDate({ from: dateString, to: dateString })}
                  className={`shrink-0 rounded px-3 py-1 text-sm font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-primary-600 text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {date.toLocaleDateString("de-DE", {
                    weekday: "short",
                    day: "2-digit",
                    month: "2-digit",
                  })}
                </button>
              );
            }
          )}
        </div>
      )}

=======
>>>>>>> develop
      {/* Board */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        accessibility={{
          announcements: {
            onDragStart({ active }) {
              const d = getActiveDragData(String(active.id));
              return `Aufgenommen: ${d?.visit.patientName ?? "Einsatz"}. Ziehen zum Zuweisen.`;
            },
<<<<<<< HEAD
            onDragOver({ active, over }) {
              if (!over) return "";
              const d = getActiveDragData(String(active.id));
              const tour = tours.find((t) => t.id === String(over.id));
              return tour
                ? `${d?.visit.patientName ?? "Einsatz"} über Tour ${tour.nurseName}.`
                : `${d?.visit.patientName ?? "Einsatz"} über „Nicht verplant".`;
=======
            onDragOver({ active }) {
              const d = getActiveDragData(String(active.id));
              return `${d?.visit.patientName ?? "Einsatz"} wird über Zielbereich gezogen.`;
>>>>>>> develop
            },
            onDragEnd({ active, over }) {
              const d = getActiveDragData(String(active.id));
              if (!over) return `${d?.visit.patientName ?? "Einsatz"} abgelegt – keine Änderung.`;
              const tour = tours.find((t) => t.id === String(over.id));
              return tour
                ? `${d?.visit.patientName ?? "Einsatz"} zu Tour ${tour.nurseName} hinzugefügt.`
                : `${d?.visit.patientName ?? "Einsatz"} zurück in „Nicht verplant".`;
            },
            onDragCancel({ active }) {
              const d = getActiveDragData(String(active.id));
              return `Abgebrochen: ${d?.visit.patientName ?? "Einsatz"} nicht verschoben.`;
            },
          },
        }}
      >
        <main
          className="flex-1 overflow-x-auto overflow-y-hidden"
          aria-label="Tourenplanungs-Pinboard"
        >
          <div className="flex gap-4 p-4 md:p-6 h-full min-w-max">
            <UnplannedPanel
              visits={unplannedVisits}
              tours={tours}
              onAssignToTour={(visitId, tourId) => {
                assignVisit(visitId, tourId).then((qs) => {
                  if (qs.status === "blocked") {
                    unassignVisit(visitId, tourId);
                    setWarningDialog({ visitId, tourId, qualStatus: qs });
                  } else if (qs.status === "warning") {
                    setWarningDialog({ visitId, tourId, qualStatus: qs });
                  }
                });
              }}
              isLoading={isLoading}
            />

            {tours.map((tour) => (
<<<<<<< HEAD
              <TourColumn
                key={tour.id}
                tour={tour}
                recommendation={recommendations.find((r) => r.tourId === tour.id)}
                isLoadingRecommendation={isLoadingRecommendations}
              />
=======
              <TourColumn key={tour.id} tour={tour} />
>>>>>>> develop
            ))}

            {/* Add tour placeholder */}
            <button
              type="button"
              onClick={() => setShowNewTour(true)}
              className="hidden md:flex h-full min-h-[200px] w-64 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-600 text-slate-400 hover:border-primary-400 hover:text-primary-500 transition-colors"
              aria-label="Weitere Tour anlegen"
            >
              + Neue Tour
            </button>
          </div>
        </main>

        <DragOverlay dropAnimation={null}>
          {activeDragData ? (
            <div className="w-64 opacity-90 rotate-2 shadow-2xl">
              {activeDragData.kind === "unplanned" ? (
                <VisitDragCard
<<<<<<< HEAD
                  data={{ kind: "unplanned", visit: activeDragData.visit as UnplannedVisit }}
=======
                  data={{
                    kind: "unplanned",
                    visit: activeDragData.visit as UnplannedVisit,
                  }}
>>>>>>> develop
                  overlay
                />
              ) : (
                <VisitDragCard
                  data={{
                    kind: "planned",
                    visit: activeDragData.visit as PlanningTour["visits"][0],
                    tourId: activeDragData.containerId,
                  }}
                  overlay
                />
              )}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* New tour dialog */}
      <NewTourDialog
        isOpen={showNewTour}
        onClose={() => setShowNewTour(false)}
        onCreate={createTour}
      />

<<<<<<< HEAD
      {/* Snapshot compare view */}
      {showCompare && selectedSnapshot?.status === "draft" && publishedSnapshot && (
        <CompareView
          draftSnapshot={selectedSnapshot}
          publishedSnapshot={publishedSnapshot}
          isOpen={showCompare}
          onClose={() => setShowCompare(false)}
        />
      )}

      {/* Qualification warning dialog — native <dialog> provides focus-trap + ESC */}
      <dialog
        ref={warningDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          setWarningDialog(null);
        }}
        aria-labelledby="qual-warn-title"
        className="m-auto w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 shadow-xl p-0 border-0 backdrop:bg-black/50"
      >
        {warningDialog && (
          <div className="p-6">
=======
      {/* Qualification warning dialog */}
      {warningDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="qual-warn-title"
        >
          <div className="w-full max-w-sm rounded-xl bg-white dark:bg-slate-900 shadow-xl p-6">
>>>>>>> develop
            <h2
              id="qual-warn-title"
              className="text-base font-semibold text-slate-900 dark:text-slate-50 mb-3"
            >
              Qualifikationshinweis
            </h2>
            <div className="mb-4">
              <QualificationBadge status={warningDialog.qualStatus} />
              <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-300">
                {warningDialog.qualStatus.reasons.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
              </ul>
            </div>
            {warningDialog.qualStatus.status === "warning" ? (
              <p className="text-sm text-slate-500 mb-4">
                Einsatz wurde trotzdem zugewiesen. Bitte sicherstellen, dass die notwendige
                Qualifikation vorhanden ist oder eine Supervision arrangiert wird.
              </p>
            ) : (
              <p className="text-sm text-slate-500 mb-4">
                Einsatz konnte nicht zugewiesen werden. Bitte einen anderen Mitarbeiter wählen.
              </p>
            )}
            <button
              type="button"
<<<<<<< HEAD
              // biome-ignore lint/a11y/noAutofocus: dialog focus management — moves focus to primary action per WCAG 2.2
              autoFocus
=======
>>>>>>> develop
              onClick={() => setWarningDialog(null)}
              className="w-full rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
            >
              Verstanden
            </button>
          </div>
<<<<<<< HEAD
        )}
      </dialog>
=======
        </div>
      )}
>>>>>>> develop
    </div>
  );
}

"use client";

import { usePlanningBoard } from "@/hooks/usePlanningBoard";
import type { PlanningTour, QualificationStatus, UnplannedVisit } from "@/lib/api/planning";
import {
  DndContext,
  type DragEndEvent,
  type DragOverEvent,
  DragOverlay,
  type DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useCallback, useState } from "react";
import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { NewTourDialog } from "./NewTourDialog";
import { QualificationBadge } from "./QualificationBadge";
import { TourColumn } from "./TourColumn";
import { UnplannedPanel } from "./UnplannedPanel";
import { VisitDragCard } from "./VisitDragCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { LayoutGrid, List } from "@/components/icons/lucide-compat";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { CopyFromPreviousDay } from "./CopyFromPreviousDay/CopyFromPreviousDay";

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
  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);
  const [showNewTour, setShowNewTour] = useState(false);
  const [warningDialog, setWarningDialog] = useState<WarningDialog | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid");

  const {
    tours,
    unplannedVisits,
    isLoading,
    activeVisitId,
    setActiveVisitId,
    assignVisit,
    unassignVisit,
    reorderVisits,
    createTour,
    refetch,
  } = usePlanningBoard(selectedDate);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 400, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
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
      if (unplanned)
        return {
          visit: unplanned,
          containerId: UNPLANNED_ID,
          kind: "unplanned",
        };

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
      setActiveVisitId(String(event.active.id));
    },
    [setActiveVisitId]
  );

  const handleDragOver = useCallback((_event: DragOverEvent) => {
    // Visual-only cross-container indicator; actual state updated on dragEnd
  }, []);

  const handleDragEnd = useCallback(
    async (event: DragEndEvent) => {
      setActiveVisitId(null);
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
    [findContainerId, tours, assignVisit, unassignVisit, reorderVisits, setActiveVisitId]
  );

  const activeDragData = activeVisitId ? getActiveDragData(activeVisitId) : null;

  const formattedDate = new Date(`${selectedDate}T00:00:00`).toLocaleDateString("de-DE", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  return (
    <div className="flex flex-col h-full" data-density="compact">
      {/* Top bar */}
      <header className="shrink-0 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 md:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold text-gray-900 dark:text-gray-50">Tourenplanung</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              {formattedDate} · {unplannedVisits.length} Einsätze offen
            </p>
          </div>

          <div className="flex items-center gap-2">
            <CopyFromPreviousDay currentDateString={selectedDate} onCopySuccess={refetch} />
            <SegmentedControl
              aria-label="Ansicht umschalten"
              options={[
                { value: "grid", label: "Karte", icon: <LayoutGrid className="w-4 h-4" /> },
                { value: "list", label: "Liste", icon: <List className="w-4 h-4" /> },
              ]}
              value={viewMode}
              onChange={(v) => setViewMode(v as "list" | "grid")}
            />
            <div>
              <OraiDatePicker
                label="Planungsdatum"
                value={new Date(selectedDate)}
                onChange={(date) => date && setSelectedDate(date.toISOString().slice(0, 10))}
              />
            </div>
            <button
              type="button"
              onClick={() => setShowNewTour(true)}
              className="flex items-center gap-1.5 rounded-md bg-primary-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
              aria-label="Neue Tour anlegen"
            >
              <span aria-hidden="true">+</span>
              <span className="hidden sm:inline">Tour</span>
            </button>
          </div>
        </div>
      </header>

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
            onDragOver({ active }) {
              const d = getActiveDragData(String(active.id));
              return `${d?.visit.patientName ?? "Einsatz"} wird über Zielbereich gezogen.`;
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
              <TourColumn key={tour.id} tour={tour} />
            ))}

            {/* Add tour placeholder */}
            <button
              type="button"
              onClick={() => setShowNewTour(true)}
              className="hidden md:flex h-full min-h-[200px] w-64 shrink-0 items-center justify-center rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 text-gray-400 hover:border-primary-400 hover:text-primary-500 transition-colors"
              aria-label="Weitere Tour anlegen"
            >
              + Tour
            </button>
          </div>
        </main>

        <DragOverlay dropAnimation={null}>
          {activeDragData ? (
            <div className="w-64 opacity-90 rotate-2 shadow-2xl">
              {activeDragData.kind === "unplanned" ? (
                <VisitDragCard
                  data={{
                    kind: "unplanned",
                    visit: activeDragData.visit as UnplannedVisit,
                  }}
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

      {/* Qualification warning dialog */}
      {warningDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="qual-warn-title"
        >
          <BackdropOverlay onClick={() => setWarningDialog(null)} />
          <div className="relative z-10 w-full max-w-sm rounded-xl bg-white dark:bg-gray-900 shadow-xl p-6">
            <h2
              id="qual-warn-title"
              className="text-base font-semibold text-gray-900 dark:text-gray-50 mb-3"
            >
              Qualifikationshinweis
            </h2>
            <div className="mb-4">
              <QualificationBadge status={warningDialog.qualStatus} />
              <ul className="mt-2 space-y-1 text-sm text-gray-600 dark:text-gray-300">
                {warningDialog.qualStatus.reasons.map((r) => (
                  <li key={r}>• {r}</li>
                ))}
              </ul>
            </div>
            {warningDialog.qualStatus.status === "warning" ? (
              <p className="text-sm text-gray-500 mb-4">
                Einsatz wurde trotzdem zugewiesen. Bitte sicherstellen, dass die notwendige
                Qualifikation vorhanden ist oder eine Supervision arrangiert wird.
              </p>
            ) : (
              <p className="text-sm text-gray-500 mb-4">
                Einsatz konnte nicht zugewiesen werden. Bitte einen anderen Mitarbeiter wählen.
              </p>
            )}
            <button
              type="button"
              onClick={() => setWarningDialog(null)}
              className="w-full rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
            >
              Verstanden
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

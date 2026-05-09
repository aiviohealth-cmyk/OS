// @ts-nocheck
"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PlanningTour, PlanningVisit } from "@/hooks/usePlanningBoard";
import type { LatLng } from "@/lib/api/routing";
import { useRouting } from "@/hooks/useRouting";

// react-leaflet is not SSR-safe — dynamic import with ssr:false is required
const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-gray-100 rounded-lg">
      <span className="text-sm text-gray-500">Karte wird geladen…</span>
    </div>
  ),
});

interface TourMapViewProps {
  planningTour: PlanningTour;
  /** Called when the user drags a pin to a new position */
  onReorder: (tourId: string, visitOrder: string[]) => Promise<void>;
  onClose?: () => void;
  /** Layout hint — bottom-sheet on mobile, side-panel on desktop */
  layout?: "bottom-sheet" | "side-panel";
}

/**
 * Map view for a single tour.
 * Shows numbered stop pins + ORS driving-time polylines.
 * Drag-to-reorder a stop in the sidebar list → calls onReorder → route recalcs.
 */
export function TourMapView({
  planningTour,
  onReorder,
  onClose,
  layout = "side-panel",
}: TourMapViewProps) {
  const { id: tourId, visits } = planningTour;

  const [localVisits, setLocalVisits] = useState<PlanningVisit[]>(visits);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [isReordering, setIsReordering] = useState(false);

  // Keep local list in sync when parent refreshes visits after reorder
  useEffect(() => {
    setLocalVisits(visits);
  }, [visits]);

  const stops: LatLng[] = useMemo(
    () =>
      localVisits
        .filter((v) => v.gpsLat != null && v.gpsLng != null)
        .map((v) => ({ lat: v.gpsLat!, lng: v.gpsLng! })),
    [localVisits],
  );

  const hasCoords = stops.length >= 2;
  const { route, isLoading: routeLoading } = useRouting(stops, {
    enabled: hasCoords,
  });

  // Drag-and-drop within the sidebar list
  const dragOverIndex = useRef<number | null>(null);

  const handleDragStart = (i: number) => setDragIndex(i);

  const handleDragOver = useCallback((e: React.DragEvent, i: number) => {
    e.preventDefault();
    dragOverIndex.current = i;
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      const from = dragIndex;
      const to = dragOverIndex.current;
      if (from == null || to == null || from === to) {
        setDragIndex(null);
        return;
      }

      const reordered = [...localVisits];
      const [moved] = reordered.splice(from, 1) as [PlanningVisit];
      reordered.splice(to, 0, moved);
      setLocalVisits(reordered);
      setDragIndex(null);
      dragOverIndex.current = null;

      setIsReordering(true);
      try {
        await onReorder(
          tourId,
          reordered.map((v) => v.id),
        );
      } catch {
        // Rollback on failure
        setLocalVisits(visits);
      } finally {
        setIsReordering(false);
      }
    },
    [dragIndex, localVisits, onReorder, tourId, visits],
  );

  const containerClass =
    layout === "bottom-sheet"
      ? "flex flex-col h-full max-h-[80vh]"
      : "flex flex-row h-full";

  return (
    <div
      className={`${containerClass} bg-white rounded-xl shadow-xl overflow-hidden`}
      data-testid="tour-map-view"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#1a5f7a] text-white shrink-0">
        <div>
          <p className="font-semibold text-sm">Karte — {tourId.slice(0, 8)}</p>
          <p className="text-xs opacity-80">{localVisits.length} Einsätze</p>
        </div>
        <div className="flex items-center gap-3">
          {routeLoading && (
            <span className="text-xs opacity-70 animate-pulse">
              Route wird berechnet…
            </span>
          )}
          {isReordering && (
            <span className="text-xs opacity-70 animate-pulse">Speichern…</span>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Karte schließen"
              className="p-1 rounded hover:bg-white/20 transition-colors"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div
        className={
          layout === "bottom-sheet"
            ? "flex flex-col flex-1 min-h-0"
            : "flex flex-row flex-1 min-h-0"
        }
      >
        {/* Leaflet map */}
        <div
          className={
            layout === "bottom-sheet"
              ? "w-full h-56 shrink-0"
              : "flex-1 min-w-0"
          }
        >
          {hasCoords ? (
            <LeafletMap visits={localVisits} route={route ?? undefined} />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50 text-gray-400 gap-2 p-4 text-center">
              <svg
                width="32"
                height="32"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
                <circle cx="12" cy="9" r="2.5" />
              </svg>
              <p className="text-sm">Keine GPS-Koordinaten vorhanden</p>
              <p className="text-xs">
                Bitte Adressen in den Stammdaten pflegen
              </p>
            </div>
          )}
        </div>

        {/* Sidebar visit list with drag-to-reorder */}
        <div
          className={
            layout === "bottom-sheet"
              ? "w-full flex-1 overflow-y-auto border-t border-gray-200"
              : "w-64 shrink-0 overflow-y-auto border-l border-gray-200"
          }
        >
          <ul className="divide-y divide-gray-100">
            {localVisits.map((visit, i) => (
              <li
                key={visit.id}
                draggable
                onDragStart={() => handleDragStart(i)}
                onDragOver={(e) => handleDragOver(e, i)}
                onDrop={handleDrop}
                className={`flex items-center gap-3 px-4 py-3 cursor-grab active:cursor-grabbing select-none transition-colors ${
                  dragIndex === i ? "opacity-40 bg-blue-50" : "hover:bg-gray-50"
                }`}
              >
                {/* Numbered badge */}
                <span className="w-7 h-7 rounded-full bg-[#1a5f7a] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {visit.patientName}
                  </p>
                  {visit.scheduledAt && (
                    <p className="text-xs text-gray-500">
                      {visit.scheduledAt}
                      {visit.durationMin ? ` · ${visit.durationMin} min` : ""}
                    </p>
                  )}
                  {route?.segments[i] && (
                    <p className="text-xs text-[#1a5f7a] mt-0.5">
                      →{" "}
                      {Math.round(
                        (route.segments[i]?.distanceMetres ?? 0) / 100,
                      ) / 10}{" "}
                      km
                    </p>
                  )}
                </div>
                {/* Drag handle affordance */}
                <svg
                  className="ml-auto text-gray-300 shrink-0"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <circle cx="9" cy="7" r="1.5" />
                  <circle cx="15" cy="7" r="1.5" />
                  <circle cx="9" cy="12" r="1.5" />
                  <circle cx="15" cy="12" r="1.5" />
                  <circle cx="9" cy="17" r="1.5" />
                  <circle cx="15" cy="17" r="1.5" />
                </svg>
              </li>
            ))}
          </ul>

          {localVisits.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-8 px-4">
              Keine Einsätze in dieser Tour
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

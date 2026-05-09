"use client";

<<<<<<< HEAD
import React, { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/atoms/Button";

interface VisitBlock {
  id: string;
  patientName: string;
  nurseName: string;
  startTime: string;
  durationMin: number;
  status: "pending" | "active" | "completed" | "late";
  address: string;
}

interface AlertItem {
  id: string;
  type: "late" | "unstarted" | "synced";
  message: string;
  nurseName: string;
  timestamp: Date;
}

const MOCK_VISITS: VisitBlock[] = [
  {
    id: "v1",
    patientName: "Maria Schmidt",
    nurseName: "Sandra Klein",
    startTime: "09:00",
    durationMin: 45,
    status: "completed",
    address: "Hauptstr. 123",
  },
  {
    id: "v2",
    patientName: "Hans Müller",
    nurseName: "Sandra Klein",
    startTime: "10:00",
    durationMin: 30,
    status: "active",
    address: "Dorfstr. 45",
  },
  {
    id: "v3",
    patientName: "Greta Werner",
    nurseName: "Sandra Klein",
    startTime: "11:00",
    durationMin: 60,
    status: "pending",
    address: "Parkweg 78",
  },
  {
    id: "v4",
    patientName: "Paul Fischer",
    nurseName: "Anna Weber",
    startTime: "09:30",
    durationMin: 30,
    status: "completed",
    address: "Waldstr. 99",
  },
  {
    id: "v5",
    patientName: "Ingrid Schulz",
    nurseName: "Anna Weber",
    startTime: "10:15",
    durationMin: 45,
    status: "late",
    address: "Bergstr. 56",
  },
];

const MOCK_ALERTS: AlertItem[] = [
  {
    id: "a1",
    type: "late",
    message: "Ingrid Schulz – 35 Min. verspätet",
    nurseName: "Anna Weber",
    timestamp: new Date(Date.now() - 35 * 60000),
  },
  {
    id: "a2",
    type: "synced",
    message: "Sandra Klein hat 8 Check-ins synchronisiert",
    nurseName: "Sandra Klein",
    timestamp: new Date(Date.now() - 5 * 60000),
  },
];

export default function ToursDashboardPage() {
  const [visits, setVisits] = useState<VisitBlock[]>(MOCK_VISITS);
  const [alerts, setAlerts] = useState<AlertItem[]>(MOCK_ALERTS);
  const [selectedNurse, setSelectedNurse] = useState<string | null>(null);
  const [showDetailDrawer, setShowDetailDrawer] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<VisitBlock | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const lastFocusedElement = React.useRef<HTMLElement | null>(null);

  // Get unique nurses
  const nurses = Array.from(new Set(visits.map((v) => v.nurseName)));

  // Simulate SSE connection
  useEffect(() => {
    const connectSSE = async () => {
      try {
        setSseConnected(true);
        // In production, this would be: new EventSource('/v1/tours/live')
        // For now, just set connected state
      } catch (error) {
        console.error("SSE connection failed:", error);
        setSseConnected(false);
      }
    };

    connectSSE();

    return () => {
      setSseConnected(false);
    };
  }, []);

  // Focus trap and restoration for modal
  useEffect(() => {
=======
import React, { useCallback, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { useGFDashboard, type GFVisitBlock, type GFAlertItem } from "@/hooks/useGFDashboard";

export default function ToursDashboardPage() {
  const { visits, alerts, isLoading, sseConnected } = useGFDashboard();
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);
  const [showDetailDrawer, setShowDetailDrawer] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<GFVisitBlock | null>(null);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const lastFocusedElement = React.useRef<HTMLElement | null>(null);

  const staffIds = Array.from(new Set(visits.map((v) => v.staffId)));

  React.useEffect(() => {
>>>>>>> develop
    if (showDetailDrawer) {
      lastFocusedElement.current = document.activeElement as HTMLElement;
      dialogRef.current?.focus();
      const handleKeyDown = (e: KeyboardEvent) => {
<<<<<<< HEAD
        if (e.key === "Escape") {
          setShowDetailDrawer(false);
        }
=======
        if (e.key === "Escape") setShowDetailDrawer(false);
>>>>>>> develop
      };
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
    if (lastFocusedElement.current) {
      lastFocusedElement.current.focus();
    }
  }, [showDetailDrawer]);

<<<<<<< HEAD
  const handleVisitClick = useCallback((visit: VisitBlock) => {
=======
  const handleVisitClick = useCallback((visit: GFVisitBlock) => {
>>>>>>> develop
    setSelectedVisit(visit);
    setShowDetailDrawer(true);
  }, []);

<<<<<<< HEAD
  const filteredVisits = selectedNurse
    ? visits.filter((v) => v.nurseName === selectedNurse)
    : visits;

  const groupedByNurse = nurses.reduce(
    (acc, nurse) => {
      acc[nurse] = visits.filter((v) => v.nurseName === nurse);
      return acc;
    },
    {} as Record<string, VisitBlock[]>
  );

=======
  const groupedByStaff = staffIds.reduce(
    (acc, staffId) => {
      acc[staffId] = visits.filter((v) => v.staffId === staffId);
      return acc;
    },
    {} as Record<string, GFVisitBlock[]>
  );

  const visibleVisits = selectedStaff != null ? (groupedByStaff[selectedStaff] ?? []) : null;

  function staffLabel(staffId: string) {
    return `Mitarbeiter …${staffId.slice(-6)}`;
  }

  function visitRowClass(status: GFVisitBlock["status"]) {
    if (status === "completed") return "bg-success-50 border-l-success-500 dark:bg-success-950";
    if (status === "active") return "bg-primary-50 border-l-primary-500 dark:bg-primary-950";
    if (status === "late") return "bg-accent-50 border-l-accent-500 dark:bg-accent-950";
    return "bg-slate-50 border-l-slate-300 dark:bg-slate-800";
  }

  function visitBadgeClass(status: GFVisitBlock["status"]) {
    if (status === "completed")
      return "bg-success-200 text-success-900 dark:bg-success-800 dark:text-success-100";
    if (status === "active")
      return "bg-primary-200 text-primary-900 dark:bg-primary-800 dark:text-primary-100";
    if (status === "late")
      return "bg-accent-200 text-accent-900 dark:bg-accent-800 dark:text-accent-100";
    return "bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100";
  }

  function visitBadgeLabel(status: GFVisitBlock["status"]) {
    if (status === "completed") return "✓ Abgeschlossen";
    if (status === "active") return "→ Aktiv";
    if (status === "late") return "⚠ Verspätet";
    return "○ Ausstehend";
  }

  function alertBgClass(type: GFAlertItem["type"]) {
    if (type === "late") return "bg-accent-50 dark:bg-accent-950 border-l-2 border-l-accent-500";
    if (type === "synced")
      return "bg-success-50 dark:bg-success-950 border-l-2 border-l-success-500";
    return "bg-slate-50 dark:bg-slate-800";
  }

>>>>>>> develop
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-h2 font-semibold text-slate-900 dark:text-slate-50">
            Touren-Dashboard
          </h1>
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${sseConnected ? "bg-success-500" : "bg-slate-300"}`}
            />
            <span className="text-caption text-slate-600 dark:text-slate-400">
              {sseConnected ? "Live" : "Offline"}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-4 sm:p-6">
<<<<<<< HEAD
        {/* Main grid view */}
=======
        {/* Main grid */}
>>>>>>> develop
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-h3 font-semibold mb-4 text-slate-900 dark:text-slate-50">
              Tagesplan
            </h2>

<<<<<<< HEAD
            {/* Nurse tabs */}
            <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
              <Button
                variant={selectedNurse === null ? "primary" : "secondary"}
                size="sm"
                onClick={() => setSelectedNurse(null)}
              >
                Alle ({nurses.length})
              </Button>
              {nurses.map((nurse) => (
                <Button
                  key={nurse}
                  variant={selectedNurse === nurse ? "primary" : "secondary"}
                  size="sm"
                  onClick={() => setSelectedNurse(nurse)}
                >
                  {nurse}
                </Button>
              ))}
            </div>

            {/* Tour grid */}
            <div className="space-y-3">
              {selectedNurse
                ? // Single nurse view
                  groupedByNurse[selectedNurse]?.map((visit) => (
                    <div
                      key={visit.id}
                      onClick={() => handleVisitClick(visit)}
                      onKeyDown={(e) => e.key === "Enter" && handleVisitClick(visit)}
                      className={`
                      p-4 rounded-lg border-l-4 cursor-pointer
                      transition-all hover:shadow-md
                      ${
                        visit.status === "completed"
                          ? "bg-success-50 border-l-success-500 dark:bg-success-950"
                          : visit.status === "active"
                            ? "bg-primary-50 border-l-primary-500 dark:bg-primary-950"
                            : visit.status === "late"
                              ? "bg-accent-50 border-l-accent-500 dark:bg-accent-950"
                              : "bg-slate-50 border-l-slate-300 dark:bg-slate-800"
                      }
                    `}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-slate-900 dark:text-slate-50">
                            {visit.patientName}
                          </h4>
                          <p className="text-caption text-slate-600 dark:text-slate-400">
                            {visit.startTime} (ca. {visit.durationMin} Min.)
                          </p>
                          <p className="text-caption text-slate-500 dark:text-slate-400 mt-1">
                            {visit.address}
                          </p>
                        </div>
                        <span
                          className={`
                        text-xs font-medium px-2 py-1 rounded
                        ${
                          visit.status === "completed"
                            ? "bg-success-200 text-success-900 dark:bg-success-800 dark:text-success-100"
                            : visit.status === "active"
                              ? "bg-primary-200 text-primary-900 dark:bg-primary-800 dark:text-primary-100"
                              : visit.status === "late"
                                ? "bg-accent-200 text-accent-900 dark:bg-accent-800 dark:text-accent-100"
                                : "bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100"
                        }
                      `}
                        >
                          {visit.status === "completed" && "✓ Abgeschlossen"}
                          {visit.status === "active" && "→ Aktiv"}
                          {visit.status === "late" && "⚠ Verspätet"}
                          {visit.status === "pending" && "○ Ausstehend"}
                        </span>
                      </div>
                    </div>
                  ))
                : // All nurses view
                  nurses.map((nurse) => (
                    <div
                      key={nurse}
                      className="border-t border-slate-200 dark:border-slate-700 pt-4 first:border-t-0 first:pt-0"
                    >
                      <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-3">
                        {nurse}
                      </h3>
                      <div className="space-y-2">
                        {groupedByNurse[nurse]?.map((visit) => (
                          <div
                            key={visit.id}
                            onClick={() => handleVisitClick(visit)}
                            onKeyDown={(e) => e.key === "Enter" && handleVisitClick(visit)}
                            className={`
                            p-3 rounded text-sm cursor-pointer
                            ${
                              visit.status === "completed"
                                ? "bg-success-100 text-success-900 dark:bg-success-900 dark:text-success-100"
                                : visit.status === "active"
                                  ? "bg-primary-100 text-primary-900 dark:bg-primary-900 dark:text-primary-100"
                                  : visit.status === "late"
                                    ? "bg-accent-100 text-accent-900 dark:bg-accent-900 dark:text-accent-100"
                                    : "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                            }
                          `}
                          >
                            <div className="flex justify-between">
                              <span className="font-medium">{visit.patientName}</span>
                              <span className="text-xs">{visit.startTime}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
            </div>
          </div>
        </div>

        {/* Right sidebar: Alerts & Status */}
        <div className="space-y-6">
          {/* Live Status Panel */}
=======
            {isLoading ? (
              <p className="text-caption text-slate-500 dark:text-slate-400">Lade Tourplan…</p>
            ) : visits.length === 0 ? (
              <p className="text-caption text-slate-500 dark:text-slate-400">
                Keine Besuche für heute geplant.
              </p>
            ) : (
              <>
                {/* Staff tabs */}
                <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
                  <Button
                    variant={selectedStaff === null ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setSelectedStaff(null)}
                  >
                    Alle ({staffIds.length})
                  </Button>
                  {staffIds.map((staffId) => (
                    <Button
                      key={staffId}
                      variant={selectedStaff === staffId ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => setSelectedStaff(staffId)}
                    >
                      {staffLabel(staffId)}
                    </Button>
                  ))}
                </div>

                {/* Visit cards */}
                <div className="space-y-3">
                  {visibleVisits != null
                    ? visibleVisits.map((visit) => (
                        <button
                          key={visit.id}
                          type="button"
                          onClick={() => handleVisitClick(visit)}
                          className={`w-full text-left p-4 rounded-lg border-l-4 cursor-pointer transition-all hover:shadow-md ${visitRowClass(visit.status)}`}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-semibold text-slate-900 dark:text-slate-50">
                                Patient …{visit.patientId.slice(-6)}
                              </h4>
                              <p className="text-caption text-slate-600 dark:text-slate-400">
                                {visit.startTime}
                                {visit.durationMin > 0 ? ` (ca. ${visit.durationMin} Min.)` : ""}
                              </p>
                            </div>
                            <span
                              className={`text-xs font-medium px-2 py-1 rounded ${visitBadgeClass(visit.status)}`}
                            >
                              {visitBadgeLabel(visit.status)}
                            </span>
                          </div>
                        </button>
                      ))
                    : staffIds.map((staffId) => (
                        <div
                          key={staffId}
                          className="border-t border-slate-200 dark:border-slate-700 pt-4 first:border-t-0 first:pt-0"
                        >
                          <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-3">
                            {staffLabel(staffId)}
                          </h3>
                          <div className="space-y-2">
                            {(groupedByStaff[staffId] ?? []).map((visit) => (
                              <button
                                key={visit.id}
                                type="button"
                                onClick={() => handleVisitClick(visit)}
                                className={`w-full text-left p-3 rounded text-sm cursor-pointer ${
                                  visit.status === "completed"
                                    ? "bg-success-100 text-success-900 dark:bg-success-900 dark:text-success-100"
                                    : visit.status === "active"
                                      ? "bg-primary-100 text-primary-900 dark:bg-primary-900 dark:text-primary-100"
                                      : visit.status === "late"
                                        ? "bg-accent-100 text-accent-900 dark:bg-accent-900 dark:text-accent-100"
                                        : "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                                }`}
                              >
                                <div className="flex justify-between">
                                  <span className="font-medium">
                                    Patient …{visit.patientId.slice(-6)}
                                  </span>
                                  <span className="text-xs">{visit.startTime}</span>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right sidebar */}
        <div className="space-y-6">
>>>>>>> develop
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-h3 font-semibold mb-4 text-slate-900 dark:text-slate-50">
              Live Status
            </h2>
<<<<<<< HEAD

=======
>>>>>>> develop
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Insgesamt</span>
                <span className="font-semibold text-slate-900 dark:text-slate-50">
                  {visits.length}
                </span>
              </div>
              <div className="flex justify-between text-success-600 dark:text-success-400">
                <span>Abgeschlossen</span>
                <span className="font-semibold">
                  {visits.filter((v) => v.status === "completed").length}
                </span>
              </div>
              <div className="flex justify-between text-primary-600 dark:text-primary-400">
                <span>Aktiv</span>
                <span className="font-semibold">
                  {visits.filter((v) => v.status === "active").length}
                </span>
              </div>
              <div className="flex justify-between text-accent-600 dark:text-accent-400">
                <span>Verspätet</span>
                <span className="font-semibold">
                  {visits.filter((v) => v.status === "late").length}
                </span>
              </div>
            </div>
          </div>

<<<<<<< HEAD
          {/* Alert List */}
=======
>>>>>>> develop
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-h3 font-semibold mb-4 text-slate-900 dark:text-slate-50">
              Meldungen
            </h2>
<<<<<<< HEAD

=======
>>>>>>> develop
            <div className="space-y-3">
              {alerts.length === 0 ? (
                <p className="text-caption text-slate-500 dark:text-slate-400">Keine Meldungen</p>
              ) : (
                alerts.map((alert) => (
                  <div
                    key={alert.id}
<<<<<<< HEAD
                    className={`
                      p-3 rounded-lg text-sm
                      ${
                        alert.type === "late"
                          ? "bg-accent-50 dark:bg-accent-950 border-l-2 border-l-accent-500"
                          : alert.type === "synced"
                            ? "bg-success-50 dark:bg-success-950 border-l-2 border-l-success-500"
                            : "bg-slate-50 dark:bg-slate-800"
                      }
                    `}
=======
                    className={`p-3 rounded-lg text-sm ${alertBgClass(alert.type)}`}
>>>>>>> develop
                  >
                    <div className="font-medium text-slate-900 dark:text-slate-50">
                      {alert.message}
                    </div>
                    <div className="text-caption text-slate-500 dark:text-slate-400 mt-1">
                      {alert.timestamp.toLocaleTimeString("de-DE", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Detail drawer */}
      {showDetailDrawer && selectedVisit && (
        <div
          className="fixed inset-0 bg-black/50 z-50 lg:hidden"
          onClick={() => setShowDetailDrawer(false)}
<<<<<<< HEAD
          onKeyDown={(e) => e.key === "Escape" && setShowDetailDrawer(false)}
          role="presentation"
        >
          <dialog
            ref={dialogRef}
            open
            className="fixed bottom-0 left-0 right-0 m-0 max-w-none border-0 bg-white dark:bg-slate-900 rounded-t-lg p-6 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            aria-labelledby="detail-drawer-title"
          >
            <h2 id="detail-drawer-title" className="text-h2 font-semibold mb-4">
              {selectedVisit.patientName}
            </h2>
            <div className="space-y-3 text-body">
              <div>
                <p className="text-slate-600 dark:text-slate-400">Pflegekraft</p>
                <p className="font-medium">{selectedVisit.nurseName}</p>
=======
          onKeyDown={(e) => {
            if (e.key === "Escape") setShowDetailDrawer(false);
          }}
          role="presentation"
        >
          <div
            ref={dialogRef}
            tabIndex={-1}
            className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 rounded-t-lg p-6 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
            // biome-ignore lint/a11y/useSemanticElements: bottom-sheet drawer uses div for custom positioning
            role="dialog"
            aria-labelledby="detail-drawer-title"
            aria-modal="true"
          >
            <h2 id="detail-drawer-title" className="text-h2 font-semibold mb-4">
              Patient …{selectedVisit.patientId.slice(-6)}
            </h2>
            <div className="space-y-3 text-body">
              <div>
                <p className="text-slate-600 dark:text-slate-400">Mitarbeiter</p>
                <p className="font-medium">{staffLabel(selectedVisit.staffId)}</p>
>>>>>>> develop
              </div>
              <div>
                <p className="text-slate-600 dark:text-slate-400">Uhrzeit</p>
                <p className="font-medium">
<<<<<<< HEAD
                  {selectedVisit.startTime} (ca. {selectedVisit.durationMin} Min.)
                </p>
              </div>
              <div>
                <p className="text-slate-600 dark:text-slate-400">Adresse</p>
                <p className="font-medium">{selectedVisit.address}</p>
              </div>
              <div>
=======
                  {selectedVisit.startTime}
                  {selectedVisit.durationMin > 0 ? ` (ca. ${selectedVisit.durationMin} Min.)` : ""}
                </p>
              </div>
              <div>
>>>>>>> develop
                <p className="text-slate-600 dark:text-slate-400">Status</p>
                <p className="font-medium capitalize">{selectedVisit.status}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="md"
              fullWidth
              onClick={() => setShowDetailDrawer(false)}
              className="mt-6"
            >
              Schließen
            </Button>
<<<<<<< HEAD
          </dialog>
=======
          </div>
>>>>>>> develop
        </div>
      )}
    </div>
  );
}

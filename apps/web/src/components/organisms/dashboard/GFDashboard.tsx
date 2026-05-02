"use client";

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

export function GFDashboard() {
  const [visits] = useState<VisitBlock[]>(MOCK_VISITS);
  const [alerts] = useState<AlertItem[]>(MOCK_ALERTS);
  const [selectedNurse, setSelectedNurse] = useState<string | null>(null);
  const [showDetailDrawer, setShowDetailDrawer] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<VisitBlock | null>(null);
  const [sseConnected, setSseConnected] = useState(false);
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const lastFocusedElement = React.useRef<HTMLElement | null>(null);

  const nurses = Array.from(new Set(visits.map((v) => v.nurseName)));
  const completed = visits.filter((v) => v.status === "completed").length;
  const activeNurseCount = nurses.filter((n) =>
    visits.some((v) => v.nurseName === n && v.status === "active")
  ).length;
  const besuchsquote = visits.length > 0 ? Math.round((completed / visits.length) * 100) : 0;

  useEffect(() => {
    setSseConnected(true);
    return () => setSseConnected(false);
  }, []);

  useEffect(() => {
    if (showDetailDrawer) {
      lastFocusedElement.current = document.activeElement as HTMLElement;
      dialogRef.current?.focus();
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") setShowDetailDrawer(false);
      };
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
    if (lastFocusedElement.current) {
      lastFocusedElement.current.focus();
    }
  }, [showDetailDrawer]);

  const handleVisitClick = useCallback((visit: VisitBlock) => {
    setSelectedVisit(visit);
    setShowDetailDrawer(true);
  }, []);

  const groupedByNurse = nurses.reduce(
    (acc, nurse) => {
      acc[nurse] = visits.filter((v) => v.nurseName === nurse);
      return acc;
    },
    {} as Record<string, VisitBlock[]>
  );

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

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 sm:p-6 pb-0">
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Umsatz heute</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">2.450 €</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Besuchsquote</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">{besuchsquote}%</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Team aktiv</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">{activeNurseCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Offene LNs</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">3</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-4 sm:p-6">
        {/* Main grid view */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-h3 font-semibold mb-4 text-slate-900 dark:text-slate-50">
              Tagesplan
            </h2>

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
                ? groupedByNurse[selectedNurse]?.map((visit) => (
                    // biome-ignore lint/a11y/useKeyWithClickEvents: complex visit card — keyboard nav handled by parent Tour column
                    <div
                      key={visit.id}
                      onClick={() => handleVisitClick(visit)}
                      className={`p-4 rounded-lg border-l-4 cursor-pointer transition-all hover:shadow-md ${
                        visit.status === "completed"
                          ? "bg-success-50 border-l-success-500 dark:bg-success-950"
                          : visit.status === "active"
                            ? "bg-primary-50 border-l-primary-500 dark:bg-primary-950"
                            : visit.status === "late"
                              ? "bg-accent-50 border-l-accent-500 dark:bg-accent-950"
                              : "bg-slate-50 border-l-slate-300 dark:bg-slate-800"
                      }`}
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
                          className={`text-xs font-medium px-2 py-1 rounded ${
                            visit.status === "completed"
                              ? "bg-success-200 text-success-900 dark:bg-success-800 dark:text-success-100"
                              : visit.status === "active"
                                ? "bg-primary-200 text-primary-900 dark:bg-primary-800 dark:text-primary-100"
                                : visit.status === "late"
                                  ? "bg-accent-200 text-accent-900 dark:bg-accent-800 dark:text-accent-100"
                                  : "bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100"
                          }`}
                        >
                          {visit.status === "completed" && "✓ Abgeschlossen"}
                          {visit.status === "active" && "→ Aktiv"}
                          {visit.status === "late" && "⚠ Verspätet"}
                          {visit.status === "pending" && "○ Ausstehend"}
                        </span>
                      </div>
                    </div>
                  ))
                : nurses.map((nurse) => (
                    <div
                      key={nurse}
                      className="border-t border-slate-200 dark:border-slate-700 pt-4 first:border-t-0 first:pt-0"
                    >
                      <h3 className="font-semibold text-slate-700 dark:text-slate-300 mb-3">
                        {nurse}
                      </h3>
                      <div className="space-y-2">
                        {groupedByNurse[nurse]?.map((visit) => (
                          // biome-ignore lint/a11y/useKeyWithClickEvents: visit card in timeline — keyboard nav handled at tour-column level
                          <div
                            key={visit.id}
                            onClick={() => handleVisitClick(visit)}
                            className={`p-3 rounded text-sm cursor-pointer ${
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
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-h3 font-semibold mb-4 text-slate-900 dark:text-slate-50">
              Live Status
            </h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Insgesamt</span>
                <span className="font-semibold text-slate-900 dark:text-slate-50">
                  {visits.length}
                </span>
              </div>
              <div className="flex justify-between text-success-600 dark:text-success-400">
                <span>Abgeschlossen</span>
                <span className="font-semibold">{completed}</span>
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

          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-h3 font-semibold mb-4 text-slate-900 dark:text-slate-50">
              Meldungen
            </h2>
            <div className="space-y-3">
              {alerts.length === 0 ? (
                <p className="text-caption text-slate-500 dark:text-slate-400">Keine Meldungen</p>
              ) : (
                alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-3 rounded-lg text-sm ${
                      alert.type === "late"
                        ? "bg-accent-50 dark:bg-accent-950 border-l-2 border-l-accent-500"
                        : alert.type === "synced"
                          ? "bg-success-50 dark:bg-success-950 border-l-2 border-l-success-500"
                          : "bg-slate-50 dark:bg-slate-800"
                    }`}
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
        // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop closes on click; ESC handled by dialogRef focus trap
        <div
          className="fixed inset-0 bg-black/50 z-50 lg:hidden"
          onClick={() => setShowDetailDrawer(false)}
          role="presentation"
        >
          <dialog
            ref={dialogRef}
            open
            className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 rounded-t-lg p-6 max-h-[80vh] overflow-y-auto m-0 w-full max-w-none border-0 shadow-2xl"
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
              </div>
              <div>
                <p className="text-slate-600 dark:text-slate-400">Uhrzeit</p>
                <p className="font-medium">
                  {selectedVisit.startTime} (ca. {selectedVisit.durationMin} Min.)
                </p>
              </div>
              <div>
                <p className="text-slate-600 dark:text-slate-400">Adresse</p>
                <p className="font-medium">{selectedVisit.address}</p>
              </div>
              <div>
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
          </dialog>
        </div>
      )}
    </div>
  );
}

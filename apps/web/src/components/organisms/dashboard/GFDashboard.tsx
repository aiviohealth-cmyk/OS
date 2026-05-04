"use client";

import React, { useCallback, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { useGFDashboard, type GFVisitBlock, type GFAlertItem } from "@/hooks/useGFDashboard";

export function GFDashboard() {
  const { visits, alerts, isLoading, sseConnected } = useGFDashboard();
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);
  const [showDetailDrawer, setShowDetailDrawer] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<GFVisitBlock | null>(null);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const lastFocusedElement = React.useRef<HTMLElement | null>(null);

  const staffIds = Array.from(new Set(visits.map((v) => v.staffId)));
  const completed = visits.filter((v) => v.status === "completed").length;
  const activeStaffCount = staffIds.filter((s) =>
    visits.some((v) => v.staffId === s && v.status === "active")
  ).length;
  const besuchsquote = visits.length > 0 ? Math.round((completed / visits.length) * 100) : 0;

  React.useEffect(() => {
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

  const handleVisitClick = useCallback((visit: GFVisitBlock) => {
    setSelectedVisit(visit);
    setShowDetailDrawer(true);
  }, []);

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

  function visitStatusClass(status: GFVisitBlock["status"]) {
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
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Besuchsquote</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            {isLoading ? "—" : `${besuchsquote}%`}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Team aktiv</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            {isLoading ? "—" : activeStaffCount}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Abgeschlossen</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            {isLoading ? "—" : completed}
          </p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Gesamt heute</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">
            {isLoading ? "—" : visits.length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-4 sm:p-6">
        {/* Main grid */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-h3 font-semibold mb-4 text-slate-900 dark:text-slate-50">
              Tagesplan
            </h2>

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
                          className={`w-full text-left p-4 rounded-lg border-l-4 cursor-pointer transition-all hover:shadow-md ${visitStatusClass(visit.status)}`}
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
                    className={`p-3 rounded-lg text-sm ${alertBgClass(alert.type)}`}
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
              </div>
              <div>
                <p className="text-slate-600 dark:text-slate-400">Uhrzeit</p>
                <p className="font-medium">
                  {selectedVisit.startTime}
                  {selectedVisit.durationMin > 0 ? ` (ca. ${selectedVisit.durationMin} Min.)` : ""}
                </p>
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
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { Button } from "@/components/atoms/Button";
import { type GFAlertItem, type GFVisitBlock, useGFDashboard } from "@/hooks/useGFDashboard";
import React, { useCallback, useState } from "react";

export default function ToursDashboardPage() {
  const { visits, alerts, isLoading, sseConnected } = useGFDashboard();
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);
  const [showDetailDrawer, setShowDetailDrawer] = useState(false);
  const [selectedVisit, setSelectedVisit] = useState<GFVisitBlock | null>(null);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const lastFocusedElement = React.useRef<HTMLElement | null>(null);

  const staffIds = Array.from(new Set(visits.map((v) => v.staffId)));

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

  function visitRowClass(status: GFVisitBlock["status"]) {
    if (status === "completed") return "bg-success-50 border-l-success-500";
    if (status === "active") return "bg-primary-50 border-l-primary-500";
    if (status === "late") return "bg-accent-50 border-l-accent-500";
    return "bg-gray-50 border-l-gray-300";
  }

  function visitBadgeClass(status: GFVisitBlock["status"]) {
    if (status === "completed") return "bg-success-200 text-success-900";
    if (status === "active") return "bg-primary-200 text-primary-900";
    if (status === "late") return "bg-accent-200 text-accent-900";
    return "bg-gray-200 text-gray-900";
  }

  function visitBadgeLabel(status: GFVisitBlock["status"]) {
    if (status === "completed") return "✓ Abgeschlossen";
    if (status === "active") return "→ Aktiv";
    if (status === "late") return "⚠ Verspätet";
    return "○ Ausstehend";
  }

  function alertBgClass(type: GFAlertItem["type"]) {
    if (type === "late") return "bg-accent-50 border-l-2 border-l-accent-500";
    if (type === "synced") return "bg-success-50 border-l-2 border-l-success-500";
    return "bg-gray-50";
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-h2 font-semibold text-gray-900">Touren-Dashboard</h1>
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${sseConnected ? "bg-success-500" : "bg-gray-300"}`}
            />
            <span className="text-caption text-gray-600">{sseConnected ? "Live" : "Offline"}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-4 sm:p-6">
        {/* Main grid */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-h3 font-semibold mb-4 text-gray-900">Tagesplan</h2>

            {isLoading ? (
              <p className="text-caption text-gray-500">Lade Tourplan…</p>
            ) : visits.length === 0 ? (
              <p className="text-caption text-gray-500">Keine Besuche für heute geplant.</p>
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
                              <h4 className="font-semibold text-gray-900">
                                Patient …{visit.patientId.slice(-6)}
                              </h4>
                              <p className="text-caption text-gray-600">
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
                          className="border-t border-gray-200 pt-4 first:border-t-0 first:pt-0"
                        >
                          <h3 className="font-semibold text-gray-700 mb-3">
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
                                    ? "bg-success-100 text-success-900"
                                    : visit.status === "active"
                                      ? "bg-primary-100 text-primary-900"
                                      : visit.status === "late"
                                        ? "bg-accent-100 text-accent-900"
                                        : "bg-gray-100 text-gray-900"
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
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-h3 font-semibold mb-4 text-gray-900">Live Status</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Insgesamt</span>
                <span className="font-semibold text-gray-900">{visits.length}</span>
              </div>
              <div className="flex justify-between text-success-600">
                <span>Abgeschlossen</span>
                <span className="font-semibold">
                  {visits.filter((v) => v.status === "completed").length}
                </span>
              </div>
              <div className="flex justify-between text-primary-600">
                <span>Aktiv</span>
                <span className="font-semibold">
                  {visits.filter((v) => v.status === "active").length}
                </span>
              </div>
              <div className="flex justify-between text-accent-600">
                <span>Verspätet</span>
                <span className="font-semibold">
                  {visits.filter((v) => v.status === "late").length}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="text-h3 font-semibold mb-4 text-gray-900">Meldungen</h2>
            <div className="space-y-3">
              {alerts.length === 0 ? (
                <p className="text-caption text-gray-500">Keine Meldungen</p>
              ) : (
                alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`p-3 rounded-lg text-sm ${alertBgClass(alert.type)}`}
                  >
                    <div className="font-medium text-gray-900">{alert.message}</div>
                    <div className="text-caption text-gray-500 mt-1">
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
            className="fixed bottom-0 left-0 right-0 bg-white rounded-t-lg p-6 max-h-[80vh] overflow-y-auto"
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
                <p className="text-gray-600">Mitarbeiter</p>
                <p className="font-medium">{staffLabel(selectedVisit.staffId)}</p>
              </div>
              <div>
                <p className="text-gray-600">Uhrzeit</p>
                <p className="font-medium">
                  {selectedVisit.startTime}
                  {selectedVisit.durationMin > 0 ? ` (ca. ${selectedVisit.durationMin} Min.)` : ""}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Status</p>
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

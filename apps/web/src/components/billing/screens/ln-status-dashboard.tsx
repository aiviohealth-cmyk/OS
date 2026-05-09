// @ts-nocheck
"use client";
import React, { useState, useMemo } from "react";
import {
  billingClient,
  type LNStatusEntry,
  type LNStatus,
} from "@/lib/api/billing";
import { useQuery } from "@tanstack/react-query";

interface LNStatusDashboardProps {
  year?: number;
  month?: number;
  onSelectPatient?: (patientId: string) => void;
  onProceedToVersand?: () => void;
}

type FilterValue = "all" | LNStatus;

const STATUS_CONFIG: Record<
  LNStatus,
  { label: string; dot: string; badge: string }
> = {
  ready: {
    label: "Bereit",
    dot: "🟢",
    badge: "bg-green-100 text-green-800",
  },
  inProgress: {
    label: "In Bearb.",
    dot: "🟡",
    badge: "bg-amber-100 text-amber-800",
  },
  incomplete: {
    label: "Offen",
    dot: "🔴",
    badge: "bg-red-100 text-red-800",
  },
};

const STATUS_SORT_ORDER: Record<LNStatus, number> = {
  incomplete: 0,
  inProgress: 1,
  ready: 2,
};

function LNStatusBadge({ status }: { status: LNStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${cfg.badge}`}
      title={cfg.label}
    >
      {cfg.dot} {cfg.label}
    </span>
  );
}

function LNProgressBar({
  confirmed,
  expected,
}: {
  confirmed: number;
  expected: number;
}) {
  const pct = expected === 0 ? 100 : Math.round((confirmed / expected) * 100);
  const color =
    pct === 100 ? "bg-green-500" : pct >= 80 ? "bg-amber-400" : "bg-red-400";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-gray-600 whitespace-nowrap">
        {confirmed} / {expected} LKs
      </span>
    </div>
  );
}

export function LNStatusDashboard({
  year = new Date().getFullYear(),
  month = new Date().getMonth() + 1,
  onSelectPatient,
  onProceedToVersand,
}: LNStatusDashboardProps) {
  const [currentYear, setCurrentYear] = useState(year);
  const [currentMonth, setCurrentMonth] = useState(month);
  const [filter, setFilter] = useState<FilterValue>("all");

  const { data, isLoading } = useQuery({
    queryKey: ["ln-status", currentYear, currentMonth],
    queryFn: () => billingClient.getLNStatus(currentYear, currentMonth),
  });

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const monthName = new Date(currentYear, currentMonth - 1).toLocaleString(
    "de-DE",
    {
      month: "long",
      year: "numeric",
    },
  );

  const filteredPatients = useMemo(() => {
    const patients = data?.patients ?? [];
    const filtered =
      filter === "all" ? patients : patients.filter((p) => p.status === filter);
    return [...filtered].sort(
      (a, b) => STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status],
    );
  }, [data?.patients, filter]);

  const summary = data?.summary;
  const allReady =
    summary != null &&
    summary.inProgress === 0 &&
    summary.incomplete === 0 &&
    summary.ready > 0;

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Leistungsnachweise</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Vorheriger Monat"
              className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
            >
              &#8249;
            </button>
            <span className="px-3 py-1 font-medium text-center min-w-40">
              {monthName}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Nächster Monat"
              className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
            >
              &#8250;
            </button>
          </div>
        </div>

        {/* KPI Bar */}
        {summary && (
          <div className="grid grid-cols-3 gap-2 mb-3">
            <button
              type="button"
              onClick={() => setFilter(filter === "ready" ? "all" : "ready")}
              className={`p-2 rounded text-sm text-left transition ${
                filter === "ready" ? "ring-2 ring-green-400" : ""
              } bg-green-50`}
            >
              <div className="text-gray-600 text-xs">Abrechnungsbereit</div>
              <div className="text-xl font-bold text-green-600">
                🟢 {summary.ready}
              </div>
            </button>
            <button
              type="button"
              onClick={() =>
                setFilter(filter === "inProgress" ? "all" : "inProgress")
              }
              className={`p-2 rounded text-sm text-left transition ${
                filter === "inProgress" ? "ring-2 ring-amber-400" : ""
              } bg-amber-50`}
            >
              <div className="text-gray-600 text-xs">In Bearbeitung</div>
              <div className="text-xl font-bold text-amber-600">
                🟡 {summary.inProgress}
              </div>
            </button>
            <button
              type="button"
              onClick={() =>
                setFilter(filter === "incomplete" ? "all" : "incomplete")
              }
              className={`p-2 rounded text-sm text-left transition ${
                filter === "incomplete" ? "ring-2 ring-red-400" : ""
              } bg-red-50`}
            >
              <div className="text-gray-600 text-xs">Unvollständig</div>
              <div className="text-xl font-bold text-red-600">
                🔴 {summary.incomplete}
              </div>
            </button>
          </div>
        )}

        {/* Filter pills */}
        {filter !== "all" && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>Filter:</span>
            <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
              {STATUS_CONFIG[filter as LNStatus].dot}{" "}
              {STATUS_CONFIG[filter as LNStatus].label}
            </span>
            <button
              type="button"
              onClick={() => setFilter("all")}
              className="text-gray-400 hover:text-gray-700"
            >
              ✕ Zurücksetzen
            </button>
          </div>
        )}
      </div>

      {/* Patient list */}
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading && (
          <div className="text-center text-gray-500 py-8">Laden...</div>
        )}

        {!isLoading && filteredPatients.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            Keine Leistungsnachweise für {monthName}
          </div>
        )}

        {/* Table header */}
        {filteredPatients.length > 0 && (
          <div className="hidden sm:grid sm:grid-cols-4 text-xs text-gray-400 uppercase tracking-wide pb-2 border-b border-gray-100 mb-2 px-1">
            <span>Patient</span>
            <span className="col-span-2">Fortschritt</span>
            <span className="text-right">Status</span>
          </div>
        )}

        <div className="space-y-2">
          {filteredPatients.map((patient) => (
            <button
              key={patient.patientId}
              type="button"
              onClick={() => onSelectPatient?.(patient.patientId)}
              className="w-full p-3 border border-gray-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition text-left"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-medium text-gray-900 text-sm">
                  {patient.patientName}
                </span>
                <LNStatusBadge status={patient.status} />
              </div>
              <LNProgressBar
                confirmed={patient.confirmedCount}
                expected={patient.expectedCount}
              />
              {patient.hasPlausibilityErrors && (
                <div className="mt-1.5 text-xs text-red-600">
                  ⚠ Plausibilitätsfehler vorhanden
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200">
        <button
          type="button"
          onClick={onProceedToVersand}
          disabled={!allReady}
          className={`w-full px-4 py-2.5 font-medium rounded transition ${
            allReady
              ? "bg-blue-500 text-white hover:bg-blue-600"
              : "bg-gray-100 text-gray-400 cursor-not-allowed"
          }`}
          title={
            allReady
              ? "Alle LNs abrechnungsbereit — weiter zum Versand"
              : "Noch nicht alle Leistungsnachweise abrechnungsbereit"
          }
        >
          {allReady
            ? "✓ Alle bereit — Weiter zum Versand"
            : "Weiter zum Versand"}
        </button>
      </div>
    </div>
  );
}

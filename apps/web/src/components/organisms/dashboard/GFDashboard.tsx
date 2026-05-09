"use client";

<<<<<<< HEAD
import React, { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/atoms/Button";
import { GFDashboardCharts } from "./GFDashboardCharts";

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
=======
import type React from "react";
import { useState, useCallback, useRef, useEffect } from "react";
import { Button } from "@/components/atoms/Button";
import { useRevenueForecast } from "@/hooks/useRevenueForecast";
import { useGFDashboard, type GFVisitBlock, type GFAlertItem } from "@/hooks/useGFDashboard";

// ── Types ──────────────────────────────────────────────────────────────────

interface TaskItem {
  id: string;
  title: string;
  description: string;
  dueTime?: string;
  priority: "high" | "medium" | "low";
  done: boolean;
}

// ── Mock tasks (no tasks API yet) ──────────────────────────────────────────

const MOCK_TASKS: TaskItem[] = [
  {
    id: "t1",
    title: "Pflegeplan überprüfen",
    description:
      "Pflegegrad 3 seit Januar — nächste Begutachtung fällig. MDK-Antrag vorbereiten und mit PDL abstimmen.",
    dueTime: "12:00",
    priority: "high",
    done: false,
  },
  {
    id: "t2",
    title: "Dienstplan KW 20 freigeben",
    description:
      "Schichten für alle 12 Pflegekräfte vollständig geplant. Überprüfung auf ArbZG-Konformität ausstehend.",
    dueTime: "14:00",
    priority: "medium",
    done: false,
  },
  {
    id: "t3",
    title: "Abrechnung Mai vorbereiten",
    description:
      "DTA-Export für AOK und Barmer erstellen. Leistungsnachweise fehlen noch (3 Einsätze).",
    priority: "high",
    done: false,
  },
  {
    id: "t4",
    title: "Neues Fahrzeug im System anlegen",
    description:
      "VW Caddy (KFZ-Kennzeichen MK-AB 1234) wurde geliefert. Fahrzeugakte + TÜV-Termin eintragen.",
    priority: "low",
    done: true,
  },
];

// ── KPI tile ───────────────────────────────────────────────────────────────

function KpiTile({
  label,
  value,
  sub,
  loading,
}: { label: string; value: string; sub?: string; loading?: boolean }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{label}</p>
      {loading ? (
        <div className="h-8 w-24 bg-slate-200 dark:bg-slate-700 animate-pulse rounded" />
      ) : (
        <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">{value}</p>
      )}
      {sub && <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">{sub}</p>}
    </div>
  );
}

// ── Compact visit row ──────────────────────────────────────────────────────

function CompactVisitRow({ visit, onClick }: { visit: GFVisitBlock; onClick: () => void }) {
  const statusColors: Record<GFVisitBlock["status"], string> = {
    completed: "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-100",
    active: "bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-100",
    late: "bg-accent-100 text-accent-800 dark:bg-accent-900 dark:text-accent-100",
    pending: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };
  const statusLabels: Record<GFVisitBlock["status"], string> = {
    completed: "✓",
    active: "→",
    late: "⚠",
    pending: "○",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full text-left flex items-center gap-3 px-3 py-2 rounded hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
    >
      <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${statusColors[visit.status]}`}>
        {statusLabels[visit.status]}
      </span>
      <span className="text-xs text-slate-500 dark:text-slate-400 w-12 shrink-0">
        {visit.startTime}
      </span>
      <span className="text-sm font-medium text-slate-900 dark:text-slate-50 truncate">
        Klient …{visit.patientId.slice(-6)}
      </span>
      <span className="text-xs text-slate-400 dark:text-slate-500 ml-auto shrink-0">
        MA …{visit.staffId.slice(-6)}
      </span>
    </button>
  );
}

// ── Compact task row ───────────────────────────────────────────────────────

function CompactTaskRow({ task }: { task: TaskItem }) {
  const priorityDot: Record<TaskItem["priority"], string> = {
    high: "bg-accent-500",
    medium: "bg-yellow-400",
    low: "bg-slate-300 dark:bg-slate-600",
  };
  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded ${task.done ? "opacity-40" : ""}`}>
      <span className={`w-2 h-2 rounded-full shrink-0 ${priorityDot[task.priority]}`} />
      <span
        className={`text-sm text-slate-900 dark:text-slate-50 truncate ${task.done ? "line-through" : ""}`}
      >
        {task.title}
      </span>
      {task.dueTime && (
        <span className="text-xs text-slate-400 dark:text-slate-500 ml-auto shrink-0">
          {task.dueTime}
        </span>
      )}
    </div>
  );
}

// ── Resizable grid panel ───────────────────────────────────────────────────

function ResizablePanel({
  title,
  children,
  defaultExpanded = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden transition-all">
      <button
        type="button"
        className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
      >
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">{title}</span>
        <svg
          className={`w-4 h-4 text-slate-400 transition-transform ${expanded ? "rotate-180" : ""}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {expanded && <div className="flex-1 overflow-y-auto">{children}</div>}
    </div>
  );
}

// ── Visit detail drawer ────────────────────────────────────────────────────

function VisitDrawer({ visit, onClose }: { visit: GFVisitBlock; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop — ESC handled via dialogRef focus trap
    <div className="fixed inset-0 bg-black/50 z-50 lg:hidden" onClick={onClose} role="presentation">
      <dialog
        ref={dialogRef}
        open
        className="fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 rounded-t-lg p-6 max-h-[80vh] overflow-y-auto m-0 w-full max-w-none border-0 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        aria-labelledby="visit-drawer-title"
      >
        <h2 id="visit-drawer-title" className="text-h2 font-semibold mb-4">
          Klient …{visit.patientId.slice(-6)}
        </h2>
        <div className="space-y-3 text-body">
          <div>
            <p className="text-slate-600 dark:text-slate-400">Pflegekraft</p>
            <p className="font-medium">MA …{visit.staffId.slice(-6)}</p>
          </div>
          <div>
            <p className="text-slate-600 dark:text-slate-400">Uhrzeit</p>
            <p className="font-medium">
              {visit.startTime} (ca. {visit.durationMin} Min.)
            </p>
          </div>
          <div>
            <p className="text-slate-600 dark:text-slate-400">Status</p>
            <p className="font-medium capitalize">{visit.status}</p>
          </div>
        </div>
        <Button variant="ghost" size="md" fullWidth onClick={onClose} className="mt-6">
          Schließen
        </Button>
      </dialog>
    </div>
  );
}

// ── Tab 1: Dashboard ───────────────────────────────────────────────────────

function DashboardTab({
  visits,
  alerts,
  onVisitClick,
}: {
  visits: GFVisitBlock[];
  alerts: GFAlertItem[];
  onVisitClick: (v: GFVisitBlock) => void;
}) {
  const currentPeriod = new Date().toISOString().slice(0, 7);
  const { data: forecast, isLoading: forecastLoading } = useRevenueForecast(currentPeriod);

  const completed = visits.filter((v) => v.status === "completed").length;
  const staffIds = Array.from(new Set(visits.map((v) => v.staffId)));
  const activeStaffCount = staffIds.filter((s) =>
    visits.some((v) => v.staffId === s && v.status === "active")
  ).length;

  const monatsumsatz = forecast
    ? `${(forecast.summary.istTotal / 100).toLocaleString("de-DE", { minimumFractionDigits: 0 })} €`
    : "—";
  const offeneRechnungen = forecast
    ? `${(forecast.summary.openPositionsCents / 100).toLocaleString("de-DE", { minimumFractionDigits: 0 })} €`
    : "—";

  const openTasks = MOCK_TASKS.filter((t) => !t.done);

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <KpiTile
          label="Monatsumsatz"
          value={monatsumsatz}
          sub={currentPeriod}
          loading={forecastLoading}
        />
        <KpiTile label="Offene Rechnungen" value={offeneRechnungen} loading={forecastLoading} />
        <KpiTile label="Aktive Klienten" value={String(visits.length)} sub="heute im Einsatz" />
        <KpiTile
          label="Mitarbeitereinsätze"
          value={`${activeStaffCount} / ${staffIds.length}`}
          sub="aktiv heute"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compact tour view */}
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-700">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Heutige Touren
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {completed}/{visits.length} abgeschlossen
            </span>
          </div>
          <div className="py-1">
            {visits.map((v) => (
              <CompactVisitRow key={v.id} visit={v} onClick={() => onVisitClick(v)} />
            ))}
          </div>
        </div>

        {/* Compact task view */}
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-200 dark:border-slate-700">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Offene Aufgaben
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {openTasks.length} offen
            </span>
          </div>
          <div className="py-1">
            {MOCK_TASKS.map((t) => (
              <CompactTaskRow key={t.id} task={t} />
            ))}
          </div>
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
          <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-700">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Meldungen</h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`px-5 py-3 text-sm flex items-start gap-3 ${
                  alert.type === "late"
                    ? "bg-accent-50 dark:bg-accent-950"
                    : alert.type === "synced"
                      ? "bg-success-50 dark:bg-success-950"
                      : ""
                }`}
              >
                <span
                  className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${
                    alert.type === "late" ? "bg-accent-500" : "bg-success-500"
                  }`}
                />
                <div className="flex-1">
                  <p className="font-medium text-slate-900 dark:text-slate-50">{alert.message}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {alert.timestamp.toLocaleTimeString("de-DE", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Tab 2: Tagesplan ───────────────────────────────────────────────────────

function TagesplanTab({
  visits,
  onVisitClick,
}: {
  visits: GFVisitBlock[];
  onVisitClick: (v: GFVisitBlock) => void;
}) {
  const [taskDone, setTaskDone] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(MOCK_TASKS.map((t) => [t.id, t.done]))
  );

  const statusColors: Record<GFVisitBlock["status"], string> = {
    completed: "bg-success-50 border-l-success-500 dark:bg-success-950",
    active: "bg-primary-50 border-l-primary-500 dark:bg-primary-950",
    late: "bg-accent-50 border-l-accent-500 dark:bg-accent-950",
    pending: "bg-slate-50 border-l-slate-300 dark:bg-slate-800",
  };
  const statusLabel: Record<GFVisitBlock["status"], string> = {
    completed: "✓ Abgeschlossen",
    active: "→ Aktiv",
    late: "⚠ Verspätet",
    pending: "○ Ausstehend",
  };
  const statusBadge: Record<GFVisitBlock["status"], string> = {
    completed: "bg-success-200 text-success-900 dark:bg-success-800 dark:text-success-100",
    active: "bg-primary-200 text-primary-900 dark:bg-primary-800 dark:text-primary-100",
    late: "bg-accent-200 text-accent-900 dark:bg-accent-800 dark:text-accent-100",
    pending: "bg-slate-200 text-slate-900 dark:bg-slate-700 dark:text-slate-100",
  };

  const priorityLabel: Record<TaskItem["priority"], string> = {
    high: "Hoch",
    medium: "Mittel",
    low: "Niedrig",
  };
  const priorityStyle: Record<TaskItem["priority"], string> = {
    high: "bg-accent-100 text-accent-800 dark:bg-accent-900 dark:text-accent-200",
    medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    low: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  };

  return (
    <div className="p-4 sm:p-6 grid grid-rows-[auto_auto] lg:grid-rows-1 lg:grid-cols-2 gap-6 h-full">
      {/* Grid 1: Tours */}
      <ResizablePanel title={`Touren-Einsätze heute (${visits.length})`}>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {visits.map((visit) => (
            <button
              key={visit.id}
              type="button"
              onClick={() => onVisitClick(visit)}
              className={`w-full text-left p-4 border-l-4 hover:brightness-95 transition-all ${statusColors[visit.status]}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-50 text-sm">
                    Klient …{visit.patientId.slice(-6)}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {visit.startTime} · {visit.durationMin} Min. · MA …{visit.staffId.slice(-6)}
                  </p>
                </div>
                <span
                  className={`text-xs font-medium px-2 py-1 rounded whitespace-nowrap shrink-0 ${statusBadge[visit.status]}`}
                >
                  {statusLabel[visit.status]}
                </span>
              </div>
            </button>
          ))}
        </div>
      </ResizablePanel>

      {/* Grid 2: Detailed task list */}
      <ResizablePanel
        title={`Aufgaben (${MOCK_TASKS.filter((t) => !taskDone[t.id]).length} offen)`}
      >
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {MOCK_TASKS.map((task) => (
            <div key={task.id} className={`p-4 ${taskDone[task.id] ? "opacity-50" : ""}`}>
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  aria-label={taskDone[task.id] ? "Als offen markieren" : "Als erledigt markieren"}
                  onClick={() =>
                    setTaskDone((prev) => ({
                      ...prev,
                      [task.id]: !prev[task.id],
                    }))
                  }
                  className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                    taskDone[task.id]
                      ? "bg-success-500 border-success-500"
                      : "border-slate-300 dark:border-slate-600 hover:border-primary-400"
                  }`}
                >
                  {taskDone[task.id] && (
                    <svg
                      className="w-3 h-3 text-white"
                      viewBox="0 0 12 12"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        d="M10 3L5 8.5 2 5.5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                      />
                    </svg>
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p
                      className={`text-sm font-semibold text-slate-900 dark:text-slate-50 ${taskDone[task.id] ? "line-through" : ""}`}
                    >
                      {task.title}
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {task.dueTime && (
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          {task.dueTime}
                        </span>
                      )}
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded ${priorityStyle[task.priority]}`}
                      >
                        {priorityLabel[task.priority]}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {task.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </ResizablePanel>
    </div>
  );
}

// ── Main GFDashboard ───────────────────────────────────────────────────────

type Tab = "dashboard" | "tagesplan";

export function GFDashboard() {
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const { visits, alerts, isLoading, sseConnected } = useGFDashboard();
  const [selectedVisit, setSelectedVisit] = useState<GFVisitBlock | null>(null);

  const handleVisitClick = useCallback((visit: GFVisitBlock) => {
    setSelectedVisit(visit);
  }, []);

  const tabs: { id: Tab; label: string }[] = [
    { id: "dashboard", label: "Dashboard" },
    { id: "tagesplan", label: "Mein Tag" },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <p className="text-slate-500 dark:text-slate-400">Lade Dashboard…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6">
        <div className="flex items-center justify-between py-3">
          <h1 className="text-h2 font-semibold text-slate-900 dark:text-slate-50">GF-Dashboard</h1>
>>>>>>> develop
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${sseConnected ? "bg-success-500" : "bg-slate-300"}`}
            />
            <span className="text-caption text-slate-600 dark:text-slate-400">
              {sseConnected ? "Live" : "Offline"}
            </span>
          </div>
        </div>
<<<<<<< HEAD
      </div>

      {/* GF Revenue Charts */}
      <div className="p-4 sm:p-6 pb-2">
        <GFDashboardCharts />
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 px-4 sm:px-6 pb-0">
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Besuchsquote</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">{besuchsquote}%</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">Team aktiv</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-slate-50">{activeNurseCount}</p>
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
=======
        {/* Tabs */}
        <div className="flex gap-0 -mb-px" role="tablist" aria-label="Dashboard-Ansichten">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`tabpanel-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? "border-primary-600 text-primary-700 dark:text-primary-400"
                  : "border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab panels */}
      <div className="flex-1">
        <div
          role="tabpanel"
          id="tabpanel-dashboard"
          aria-labelledby="tab-dashboard"
          hidden={activeTab !== "dashboard"}
        >
          <DashboardTab visits={visits} alerts={alerts} onVisitClick={handleVisitClick} />
        </div>
        <div
          role="tabpanel"
          id="tabpanel-tagesplan"
          aria-labelledby="tab-tagesplan"
          hidden={activeTab !== "tagesplan"}
        >
          <TagesplanTab visits={visits} onVisitClick={handleVisitClick} />
        </div>
      </div>

      {/* Visit detail drawer */}
      {selectedVisit && (
        <VisitDrawer visit={selectedVisit} onClose={() => setSelectedVisit(null)} />
>>>>>>> develop
      )}
    </div>
  );
}

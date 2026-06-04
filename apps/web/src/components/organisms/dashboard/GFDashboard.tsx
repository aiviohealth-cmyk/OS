"use client";

import { Button } from "@/components/atoms/Button";
import { type GFAlertItem, type GFVisitBlock, useGFDashboard } from "@/hooks/useGFDashboard";
import { useRevenueForecast } from "@/hooks/useRevenueForecast";
import {
  useReassessmentTasks,
  type ReassessmentTask as ReassessmentTaskType,
} from "@/hooks/useReassessmentTasks";
import {
  CalendarOff,
  CheckSquare,
  Loader2,
  CheckCircle,
  AlertTriangle,
} from "@/components/icons/lucide-compat";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";

const EMPTY_CARD_STYLE: React.CSSProperties = {
  border: "1.5px dashed #d4d4d4",
  backgroundImage:
    "repeating-linear-gradient(-45deg, transparent, transparent 8px, rgba(0,0,0,0.015) 8px, rgba(0,0,0,0.015) 9px)",
};

function EmptyListArea({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div
      className="rounded-lg flex flex-col items-center justify-center gap-2 p-6 m-2"
      style={{ background: "#fafafa", border: "1px dashed #d4d4d4", minHeight: "200px" }}
    >
      <span style={{ color: "#d4d4d4" }}>{icon}</span>
      <p style={{ fontSize: "14px", fontWeight: 600, color: "#737373" }}>{title}</p>
      <p style={{ fontSize: "13px", color: "#a3a3a3" }}>{subtitle}</p>
    </div>
  );
}

// ── Types ──────────────────────────────────────────────────────────────────

interface TaskItem {
  id: string;
  title: string;
  description: string;
  dueTime?: string;
  priority: "high" | "medium" | "low";
  done: boolean;
}

type CombinedTask = TaskItem | (ReassessmentTaskType & { dueTime?: string });

const MOCK_TASKS: TaskItem[] = [];

// ── KPI tile ───────────────────────────────────────────────────────────────

function KpiTile({
  label,
  value,
  sub,
  loading,
  isEmpty,
  emptyHint,
  ctaHref,
  ctaLabel,
}: {
  label: string;
  value: string;
  sub?: string;
  loading?: boolean;
  isEmpty?: boolean;
  emptyHint?: string;
  ctaHref?: string;
  ctaLabel?: string;
}) {
  const showEmpty = !loading && isEmpty;
  return (
    <div
      className={`rounded-lg p-5 shadow-sm ${showEmpty ? "" : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700"} flex flex-col`}
      style={showEmpty ? EMPTY_CARD_STYLE : undefined}
    >
      <p
        className="text-[11px] font-medium uppercase tracking-[0.04em]"
        style={{ color: "#767676" }}
      >
        {label}
      </p>
      {loading ? (
        <div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 animate-pulse rounded mt-1" />
      ) : (
        <p
          className="text-[32px] font-bold mt-1 text-brand-ink"
          style={showEmpty ? { color: "#d4d4d4" } : undefined}
        >
          {showEmpty ? "—" : value}
        </p>
      )}
      {showEmpty && emptyHint ? (
        <>
          <p className="text-[11px] mt-1" style={{ color: "#a3a3a3" }}>
            {emptyHint}
          </p>
          {ctaHref && ctaLabel && (
            <a
              href={ctaHref}
              className="mt-3 inline-block text-xs font-medium text-brand-ink hover:underline"
            >
              {ctaLabel} →
            </a>
          )}
        </>
      ) : sub ? (
        <p className="text-xs mt-1 flex items-center gap-1" style={{ color: "#767676" }}>
          {sub}
        </p>
      ) : null}
    </div>
  );
}

// ── Compact visit row ──────────────────────────────────────────────────────

function CompactVisitRow({ visit, onClick }: { visit: GFVisitBlock; onClick: () => void }) {
  const statusColors: Record<GFVisitBlock["status"], string> = {
    completed: "bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-100",
    active: "bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-100",
    late: "bg-accent-100 text-accent-800 dark:bg-accent-900 dark:text-accent-100",
    pending: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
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
      className="w-full text-left flex items-center gap-3 px-3 py-2 rounded hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
    >
      <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${statusColors[visit.status]}`}>
        {visit.status === "completed" ? (
          <CheckCircle className="w-3 h-3" />
        ) : visit.status === "late" ? (
          <AlertTriangle className="w-3 h-3" />
        ) : (
          statusLabels[visit.status]
        )}
      </span>
      <span className="text-xs text-gray-500 dark:text-gray-400 w-12 shrink-0">
        {visit.startTime}
      </span>
      <span className="text-sm font-medium text-gray-900 dark:text-gray-50 truncate">
        Klient …{visit.patientId.slice(-6)}
      </span>
      <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto shrink-0">
        MA …{visit.staffId.slice(-6)}
      </span>
    </button>
  );
}

// ── Compact task row ───────────────────────────────────────────────────────

function CompactTaskRow({ task }: { task: CombinedTask }) {
  const priorityDot: Record<TaskItem["priority"], string> = {
    high: "bg-accent-500",
    medium: "bg-yellow-400",
    low: "bg-gray-300 dark:bg-gray-600",
  };
  const isDone = "done" in task ? task.done : task.status === "completed";
  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded ${isDone ? "opacity-40" : ""}`}>
      <span className={`w-2 h-2 rounded-full shrink-0 ${priorityDot[task.priority]}`} />
      <span
        className={`text-sm text-gray-900 dark:text-gray-50 truncate ${isDone ? "line-through" : ""}`}
      >
        {task.title}
      </span>
      {task.dueTime && (
        <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto shrink-0">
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
    <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden transition-all">
      <button
        type="button"
        className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
      >
        <span className="text-[10px] font-normal text-gray-500 uppercase tracking-[0.08em]">
          {title}
        </span>
        <svg
          className={`w-4 h-4 text-gray-400 transition-transform ${expanded ? "rotate-180" : ""}`}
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
        className="fixed bottom-0 left-0 right-0 bg-white dark:bg-gray-900 rounded-t-lg p-6 max-h-[80vh] overflow-y-auto m-0 w-full max-w-none border-0 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        aria-labelledby="visit-drawer-title"
      >
        <h2 id="visit-drawer-title" className="text-h2 font-semibold mb-4">
          Klient …{visit.patientId.slice(-6)}
        </h2>
        <div className="space-y-3 text-body">
          <div>
            <p className="text-gray-600 dark:text-gray-400">Pflegekraft</p>
            <p className="font-medium">MA …{visit.staffId.slice(-6)}</p>
          </div>
          <div>
            <p className="text-gray-600 dark:text-gray-400">Uhrzeit</p>
            <p className="font-medium">
              {visit.startTime} (ca. {visit.durationMin} Min.)
            </p>
          </div>
          <div>
            <p className="text-gray-600 dark:text-gray-400">Status</p>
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
      <div className="grid grid-cols-3 gap-4">
        <KpiTile
          label="Monatsumsatz"
          value={monatsumsatz}
          sub={currentPeriod}
          loading={forecastLoading}
        />
        <KpiTile label="Offene Rechnungen" value={offeneRechnungen} loading={forecastLoading} />
        <KpiTile
          label="Aktive Klienten"
          value={String(visits.length)}
          sub="heute im Einsatz"
          isEmpty={visits.length === 0}
          emptyHint="Noch keine Klienten angelegt"
          ctaHref="/klienten"
          ctaLabel="Klienten anlegen"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compact tour view */}
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-[10px] font-normal text-gray-500 uppercase tracking-[0.08em]">
              Heutige Touren
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {completed}/{visits.length} abgeschlossen
            </span>
          </div>
          <div className="py-1">
            {visits.length === 0 ? (
              <EmptyListArea
                icon={<CalendarOff className="w-12 h-12" />}
                title="Keine Touren heute"
                subtitle="Es sind keine Touren für heute geplant"
              />
            ) : (
              visits.map((v) => (
                <CompactVisitRow key={v.id} visit={v} onClick={() => onVisitClick(v)} />
              ))
            )}
          </div>
        </div>

        {/* Compact task view */}
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-[10px] font-normal text-gray-500 uppercase tracking-[0.08em]">
              Offene Aufgaben
            </h2>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {openTasks.length} offen
            </span>
          </div>
          <div className="py-1">
            {MOCK_TASKS.length === 0 ? (
              <EmptyListArea
                icon={<CheckSquare className="w-12 h-12" />}
                title="Keine offenen Aufgaben"
                subtitle="Aktuell sind keine Aufgaben offen"
              />
            ) : (
              MOCK_TASKS.map((t) => <CompactTaskRow key={t.id} task={t} />)
            )}
          </div>
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-[10px] font-normal text-gray-500 uppercase tracking-[0.08em]">
              Meldungen
            </h2>
          </div>
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`px-4 py-3 text-sm flex items-start gap-3 ${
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
                  <p className="font-medium text-gray-900 dark:text-gray-50">{alert.message}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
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
  const { tasks: reassessmentTasks, completeTask } = useReassessmentTasks();
  const [taskDone, setTaskDone] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      reassessmentTasks.length > 0
        ? reassessmentTasks.map((t) => [t.id, t.status === "completed"])
        : []
    )
  );

  const statusColors: Record<GFVisitBlock["status"], string> = {
    completed: "bg-success-50 border-l-success-500 dark:bg-success-950",
    active: "bg-primary-50 border-l-primary-500 dark:bg-primary-950",
    late: "bg-accent-50 border-l-accent-500 dark:bg-accent-950",
    pending: "bg-gray-50 border-l-gray-300 dark:bg-gray-800",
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
    pending: "bg-gray-200 text-gray-900 dark:bg-gray-700 dark:text-gray-100",
  };

  const priorityLabel: Record<TaskItem["priority"], string> = {
    high: "Hoch",
    medium: "Mittel",
    low: "Niedrig",
  };
  const priorityStyle: Record<TaskItem["priority"], string> = {
    high: "bg-accent-100 text-accent-800 dark:bg-accent-900 dark:text-accent-200",
    medium: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    low: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  };

  return (
    <div className="p-4 sm:p-6 grid grid-rows-[auto_auto] lg:grid-rows-1 lg:grid-cols-2 gap-6 h-full">
      {/* Grid 1: Tours */}
      <ResizablePanel title={`Touren-Einsätze heute (${visits.length})`}>
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {visits.length === 0 && (
            <EmptyListArea
              icon={<CalendarOff className="w-12 h-12" />}
              title="Keine Touren heute"
              subtitle="Es sind keine Touren für heute geplant"
            />
          )}
          {visits.map((visit) => (
            <button
              key={visit.id}
              type="button"
              onClick={() => onVisitClick(visit)}
              className={`w-full text-left p-4 border-l-4 hover:brightness-95 transition-all ${statusColors[visit.status]}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-gray-50 text-sm">
                    Klient …{visit.patientId.slice(-6)}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                    {visit.startTime} · {visit.durationMin} Min. · MA …{visit.staffId.slice(-6)}
                  </p>
                </div>
                <span
                  className={`text-xs font-medium px-2 py-1 rounded whitespace-nowrap shrink-0 ${statusBadge[visit.status]}`}
                >
                  {visit.status === "completed" ? (
                    <CheckCircle className="w-3 h-3" />
                  ) : visit.status === "late" ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : (
                    statusLabel[visit.status]
                  )}
                </span>
              </div>
            </button>
          ))}
        </div>
      </ResizablePanel>

      {/* Grid 2: Detailed task list */}
      <ResizablePanel
        title={`Aufgaben (${reassessmentTasks.length > 0 ? reassessmentTasks.filter((t) => t.status !== "completed").length : MOCK_TASKS.filter((t) => !taskDone[t.id]).length} offen)`}
      >
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {reassessmentTasks.length > 0
            ? reassessmentTasks.map((task) => {
                const isDone = task.status === "completed";
                return (
                  <div key={task.id} className={`p-4 ${isDone ? "opacity-50" : ""}`}>
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        aria-label={isDone ? "Als offen markieren" : "Als erledigt markieren"}
                        onClick={async () => {
                          await completeTask(task.id);
                        }}
                        className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                          isDone
                            ? "bg-success-500 border-success-500"
                            : "border-gray-300 dark:border-gray-600 hover:border-primary-400"
                        }`}
                      >
                        {isDone && (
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
                            className={`text-sm font-semibold text-gray-900 dark:text-gray-50 ${isDone ? "line-through" : ""}`}
                          >
                            {task.title}
                          </p>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`text-xs px-1.5 py-0.5 rounded ${priorityStyle[task.priority]}`}
                            >
                              {priorityLabel[task.priority]}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                          {task.description}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })
            : MOCK_TASKS.map((task) => (
                <div key={task.id} className={`p-4 ${taskDone[task.id] ? "opacity-50" : ""}`}>
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      aria-label={
                        taskDone[task.id] ? "Als offen markieren" : "Als erledigt markieren"
                      }
                      onClick={() =>
                        setTaskDone((prev) => ({
                          ...prev,
                          [task.id]: !prev[task.id],
                        }))
                      }
                      className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                        taskDone[task.id]
                          ? "bg-success-500 border-success-500"
                          : "border-gray-300 dark:border-gray-600 hover:border-primary-400"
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
                          className={`text-sm font-semibold text-gray-900 dark:text-gray-50 ${taskDone[task.id] ? "line-through" : ""}`}
                        >
                          {task.title}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {task.dueTime && (
                            <span className="text-xs text-gray-400 dark:text-gray-500">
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
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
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
      <div className="min-h-screen bg-brand-mist dark:bg-gray-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-mist dark:bg-gray-950 flex flex-col">
      {isLoading && (
        <div className="flex items-center justify-center h-16 bg-brand-mist dark:bg-gray-950 border-b border-gray-200 dark:border-gray-700">
          <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
          <span className="ml-2 text-sm text-gray-500">Laden…</span>
        </div>
      )}
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6">
        <div className="flex items-center justify-between py-3">
          <h1 className="text-h2 font-semibold text-gray-900 dark:text-gray-50">GF-Dashboard</h1>
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${sseConnected ? "bg-success-500" : "bg-gray-300"}`}
            />
            <span className="text-caption text-gray-600 dark:text-gray-400">
              {sseConnected ? "Live" : "Offline"}
            </span>
          </div>
        </div>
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
              className="px-4 py-2.5 text-sm font-medium border-b-2 transition-colors"
              style={{
                borderColor: activeTab === tab.id ? "var(--brand-ink)" : "transparent",
                color: activeTab === tab.id ? "var(--brand-ink)" : undefined,
              }}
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
      )}
    </div>
  );
}

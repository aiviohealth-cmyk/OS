"use client";

import { Button } from "@/components/atoms/Button";
import { type GFAlertItem, type GFVisitBlock, useGFDashboard } from "@/hooks/useGFDashboard";
import { useRevenueForecast } from "@/hooks/useRevenueForecast";
import {
  useReassessmentTasks,
  type ReassessmentTask as ReassessmentTaskType,
} from "@/hooks/useReassessmentTasks";
import {
  Bell,
  CalendarOff,
  CheckSquare,
  Info,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Users,
  Clock,
  Umbrella,
  X,
} from "@/components/icons/lucide-compat";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";

const EMPTY_CARD_STYLE: React.CSSProperties = {
  border: "1.5px dashed #d4d4d4",
  backgroundImage:
    "repeating-linear-gradient(-45deg, transparent, transparent 8px, rgba(0,0,0,0.015) 8px, rgba(0,0,0,0.015) 9px)",
};

// ── Sparkline Component (S-2) ──────────────────────────────────────────────

function Sparkline({
  data,
  trendType,
}: {
  data: number[];
  trendType: "up" | "down" | "neutral";
  hasPolyline?: boolean;
}) {
  const width = 64;
  const height = 24;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data
    .map((val, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * height;
      return `${x},${y}`;
    })
    .join(" ");

  const color =
    trendType === "up"
      ? "var(--semantic-success, #10B981)"
      : trendType === "down"
        ? "var(--semantic-warning, #F97316)"
        : "#9CA3AF";

  return (
    <svg width={width} height={height} className="shrink-0" aria-label="7-Tage Trend" role="img">
      <title>7-Tage Trend</title>
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function EmptyListArea({
  icon,
  title,
  subtitle,
  actionHref,
  actionLabel,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div
      className="rounded-lg flex flex-col items-center justify-center gap-2 p-6 m-2"
      style={{ background: "#fafafa", border: "1px dashed #d4d4d4", minHeight: "200px" }}
    >
      <span style={{ color: "var(--gray-400, #d4d4d4)", marginBottom: "8px" }}>{icon}</span>
      <p style={{ fontSize: "14px", fontWeight: 600, color: "#737373" }}>{title}</p>
      <p style={{ fontSize: "13px", color: "#a3a3a3" }}>{subtitle}</p>
      {actionHref && actionLabel && (
        <Button
          variant="secondary"
          className="mt-3 rounded-md h-9"
          onClick={() => {
            window.location.href = actionHref;
          }}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

// ── KI Suggestion Card (S-7) ──────────────────────────────────────────────

function KisuggestionCard() {
  const [dismissed, setDismissed] = useState(false);
  const [suggestion, setSuggestion] = useState({
    title: "KI-Empfehlung",
    text: "Du hast 3 offene MDK-Antworten, soll ich dir helfen?",
  });

  if (dismissed) return null;

  return (
    <div
      className="max-w-[480px] p-4 rounded-lg border border-gray-200 bg-gray-50"
      style={{ boxShadow: "var(--elev-1)" }}
    >
      <div className="flex items-start gap-3">
        {/* Breathing Ring — canonical component (BG Kap. 22C) */}
        <AtmenderRing size="lg" className="shrink-0" />
        {/* Content */}
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-brand-ink mb-1">{suggestion.title}</h3>
          <p className="text-xs text-gray-700 mb-3">{suggestion.text}</p>
          <div className="flex gap-2">
            <button
              type="button"
              className="h-9 px-4 text-sm font-medium text-white rounded-lg hover:opacity-90 transition-opacity"
              style={{ backgroundColor: "var(--brand-ink)" }}
              onClick={() => {}}
            >
              Annehmen
            </button>
            <button
              type="button"
              className="h-9 px-4 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              onClick={() => setDismissed(true)}
            >
              Ignorieren
            </button>
          </div>
        </div>
        {/* Dismiss */}
        <button
          type="button"
          className="text-gray-400 hover:text-gray-600"
          onClick={() => setDismissed(true)}
          aria-label="Schließen"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

// ── Greeting Header ────────────────────────────────────────────────────────

function GreetingHeader() {
  const { user } = useAuth();
  const [greeting, setGreeting] = useState("Guten Tag");
  const [formattedDate, setFormattedDate] = useState("");

  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();

    if (hour >= 5 && hour < 12) setGreeting("Guten Morgen");
    else if (hour >= 12 && hour < 18) setGreeting("Guten Tag");
    else setGreeting("Guten Abend");

    const dateFormatter = new Intl.DateTimeFormat("de-DE", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    setFormattedDate(dateFormatter.format(now));
  }, []);

  return (
    <div className="px-4 sm:px-6 py-4 bg-white border-b border-gray-200">
      <h1 className="text-[24px] font-bold text-brand-ink mb-1">
        {greeting}
        {user?.firstName ? `, ${user.firstName}.` : "."}
      </h1>
      <p className="text-[13px] font-normal" style={{ color: "var(--gray-600, #52525B)" }}>
        {formattedDate}
      </p>
    </div>
  );
}

// ── Week Overview (Mo–Su) ──────────────────────────────────────────────────

function WeekOverview({ visits }: { visits: GFVisitBlock[] }) {
  const router = useRouter();
  const days = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
  const today = new Date();
  const currentDayIndex = today.getDay() === 0 ? 6 : today.getDay() - 1;

  const getStartOfWeek = (date: Date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const startOfWeek = getStartOfWeek(today);
  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(d.getDate() + i);
    return d;
  });

  const getToursForDay = (date: Date) => {
    return visits.filter((v) => {
      const visitDate = new Date(v.startTime);
      return (
        visitDate.getDate() === date.getDate() &&
        visitDate.getMonth() === date.getMonth() &&
        visitDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const getStatusColor = (count: number) => {
    if (count === 0) return "bg-gray-300";
    if (count <= 3) return "bg-success-500";
    if (count <= 6) return "bg-primary-500";
    return "bg-accent-500";
  };

  const navigateToDay = (date: Date) => {
    const iso = date.toISOString().slice(0, 10);
    router.push(`/tagesplan?date=${iso}`);
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h3
        className="text-[11px] font-medium uppercase tracking-[0.04em] mb-3"
        style={{ color: "#767676" }}
      >
        Diese Woche
      </h3>
      <div className="grid grid-cols-7 gap-2">
        {weekDates.map((date) => {
          const dateIndex = weekDates.indexOf(date);
          const dayVisits = getToursForDay(date);
          const isToday = dateIndex === currentDayIndex;
          const dayName = days[dateIndex];
          return (
            <button
              key={date.toISOString()}
              type="button"
              onClick={() => navigateToDay(date)}
              className={`flex flex-col items-center p-2 rounded transition-colors hover:bg-gray-50 ${
                isToday ? "bg-brand-mist border-b-2 border-brand-ink" : ""
              }`}
              style={isToday ? { borderColor: "var(--brand-ink, '#0A0A0F')" } : undefined}
              aria-label={`${dayName} ${date.getDate()}, ${dayVisits.length} Touren`}
            >
              <span className="text-[10px] text-gray-500 mb-1">{dayName}</span>
              <div className="flex flex-col items-center justify-center gap-0.5">
                <span className="text-[11px] font-semibold text-gray-700">
                  {dayVisits.length > 0 ? dayVisits.length : "—"}
                </span>
                <div
                  className={`w-2 h-2 rounded-full ${dayVisits.length > 0 ? getStatusColor(dayVisits.length) : "bg-gray-200"}`}
                />
              </div>
              <span className="text-[11px] font-medium text-gray-700 mt-1">{date.getDate()}</span>
            </button>
          );
        })}
      </div>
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

// ── KPI tile (Hero + Secondary) ────────────────────────────────────────────

function KpiTile({
  label,
  value,
  sub,
  loading,
  isEmpty,
  emptyHint,
  ctaHref,
  ctaLabel,
  emptyIcon,
  isHero = false,
  trendValue,
  trendType,
  sparklineData,
  sparklineTrend,
  style,
}: {
  label: string;
  value: string;
  sub?: string;
  loading?: boolean;
  isEmpty?: boolean;
  emptyHint?: string;
  ctaHref?: string;
  ctaLabel?: string;
  emptyIcon?: React.ReactNode;
  isHero?: boolean;
  trendValue?: string;
  trendType?: "up" | "down" | "neutral";
  sparklineData?: number[];
  sparklineTrend?: "up" | "down" | "neutral";
  hasPolyline?: boolean;
  style?: React.CSSProperties;
}) {
  const showEmpty = !loading && isEmpty;
  return (
    <div
      className={`rounded-lg p-5 ${showEmpty ? "" : "bg-white border border-gray-200"} flex flex-col ${showEmpty ? "items-center justify-center text-center" : ""}`}
      style={{
        ...(showEmpty ? EMPTY_CARD_STYLE : {}),
        boxShadow: isHero ? "var(--elev-2)" : "var(--elev-1)",
        ...style,
      }}
    >
      {showEmpty && emptyIcon && <div className="mb-2 text-gray-300">{emptyIcon}</div>}
      <p
        className={`text-[11px] font-medium uppercase tracking-[0.04em] ${showEmpty ? "text-center" : ""}`}
        style={{ color: "#767676" }}
      >
        {label}
      </p>
      {loading ? (
        <div
          className={`bg-gray-200 animate-pulse rounded mt-1 ${isHero ? "h-12 w-32" : "h-8 w-24"}`}
        />
      ) : (
        <p
          className={`mt-1 font-bold text-brand-ink ${isHero ? "text-[48px] leading-tight" : "text-[32px]"}`}
          style={showEmpty ? { color: "#d4d4d4" } : undefined}
        >
          {showEmpty ? "—" : value}
        </p>
      )}
      {!showEmpty && trendValue && (
        <div className="flex items-center gap-1 mt-1">
          {trendType === "up" && <TrendingUp className="w-4 h-4 text-semantic-success" />}
          {trendType === "down" && <TrendingDown className="w-4 h-4 text-semantic-warning" />}
          {trendType === "neutral" && <Minus className="w-4 h-4 text-gray-400" />}
          <span
            className={`text-xs ${trendType === "up" ? "text-success-600" : trendType === "down" ? "text-accent-600" : "text-gray-500"}`}
          >
            {trendValue}
          </span>
        </div>
      )}
      {/* Sparkline (S-2) */}
      {!showEmpty && sparklineData && (
        <div className="mt-2 flex items-center justify-between">
          <Sparkline
            data={sparklineData}
            trendType={sparklineTrend || "neutral"}
            hasPolyline={true}
          />
          <span className="text-[10px] text-gray-500">7 Tage</span>
        </div>
      )}
      {showEmpty && emptyHint ? (
        <>
          <p className="text-[11px] mt-1" style={{ color: "var(--gray-400, #a3a3a3)" }}>
            {emptyHint}
          </p>
          {ctaHref && ctaLabel && (
            <a
              href={ctaHref}
              className="inline-flex items-center justify-center mt-3 rounded-md h-9 px-3 text-sm font-medium text-primary-600 hover:bg-gray-100 transition-colors"
            >
              {ctaLabel}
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
    completed: "bg-success-100 text-success-800",
    active: "bg-primary-100 text-primary-800",
    late: "bg-accent-100 text-accent-800",
    pending: "bg-gray-100 text-gray-700",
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
      className="w-full text-left flex items-center gap-3 px-3 py-2 rounded hover:bg-gray-50 transition-colors"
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
      <span className="text-xs text-gray-500 w-12 shrink-0">{visit.startTime}</span>
      <span className="text-sm font-medium text-gray-900 truncate">
        Klient …{visit.patientId.slice(-6)}
      </span>
      <span className="text-xs text-gray-4000 ml-auto shrink-0">MA …{visit.staffId.slice(-6)}</span>
    </button>
  );
}

// ── Compact task row ───────────────────────────────────────────────────────

function CompactTaskRow({ task }: { task: CombinedTask }) {
  const priorityDot: Record<TaskItem["priority"], string> = {
    high: "bg-accent-500",
    medium: "bg-yellow-400",
    low: "bg-gray-300",
  };
  const isDone = "done" in task ? task.done : task.status === "completed";
  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded ${isDone ? "opacity-40" : ""}`}>
      <span className={`w-2 h-2 rounded-full shrink-0 ${priorityDot[task.priority]}`} />
      <span className={`text-sm text-gray-900 truncate ${isDone ? "line-through" : ""}`}>
        {task.title}
      </span>
      {task.dueTime && (
        <span className="text-xs text-gray-4000 ml-auto shrink-0">{task.dueTime}</span>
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
    <div className="bg-white rounded-lg border border-gray-200 flex flex-col overflow-hidden transition-all">
      <button
        type="button"
        className="flex items-center justify-between px-4 py-3 border-b border-gray-200 hover:bg-gray-50 transition-colors"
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
        className="fixed bottom-0 left-0 right-0 bg-white rounded-t-lg p-6 max-h-[80vh] overflow-y-auto m-0 w-full max-w-none border-0 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        aria-labelledby="visit-drawer-title"
      >
        <h2 id="visit-drawer-title" className="text-h2 font-semibold mb-4">
          Klient …{visit.patientId.slice(-6)}
        </h2>
        <div className="space-y-3 text-body">
          <div>
            <p className="text-gray-600">Pflegekraft</p>
            <p className="font-medium">MA …{visit.staffId.slice(-6)}</p>
          </div>
          <div>
            <p className="text-gray-600">Uhrzeit</p>
            <p className="font-medium">
              {visit.startTime} (ca. {visit.durationMin} Min.)
            </p>
          </div>
          <div>
            <p className="text-gray-600">Status</p>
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

  // Zeitkonto mock data (S-2)
  const zeitkontoData = {
    balance: "+12h 45min",
    trend: "+2h 15min",
    trendType: "up" as const,
    sparklineData: [10, 12, 11, 13, 12, 14, 12.75],
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Greeting Header */}
      <GreetingHeader />

      {/* KI Suggestion Card (S-7) */}
      <KisuggestionCard />

      {/* KPI row - Hero + Secondary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiTile
          label="Monatsumsatz"
          value={monatsumsatz}
          sub={currentPeriod}
          loading={forecastLoading}
          isHero
          trendValue={forecast ? "+2,3%" : undefined}
          trendType={forecast ? "up" : undefined}
          sparklineData={[100, 110, 105, 120, 115, 130, 125]}
          sparklineTrend="up"
          hasPolyline={true}
          style={{ boxShadow: "var(--elev-1)" }}
        />
        <KpiTile
          label="Zeitkonto"
          value={zeitkontoData.balance}
          trendValue={zeitkontoData.trend}
          trendType={zeitkontoData.trendType}
          sparklineData={zeitkontoData.sparklineData}
          sparklineTrend={zeitkontoData.trendType}
          hasPolyline={true}
          style={{ boxShadow: "var(--elev-1)" }}
        />
        <KpiTile
          label="Offene Rechnungen"
          value={offeneRechnungen}
          loading={forecastLoading}
          trendValue={forecast ? "-5%" : undefined}
          trendType={forecast ? "down" : undefined}
        />
        <KpiTile
          label="Aktive Klienten"
          value={String(visits.length)}
          sub="heute im Einsatz"
          isEmpty={visits.length === 0}
          emptyHint="Noch keine Klienten angelegt"
          ctaHref="/klienten"
          ctaLabel="Klienten anlegen"
          emptyIcon={<Users className="w-8 h-8" />}
        />
      </div>

      {/* Week Overview */}
      <WeekOverview visits={visits} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Compact tour view */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
            <h2 className="text-[10px] font-normal text-gray-500 uppercase tracking-[0.08em]">
              Heutige Touren
            </h2>
            <span className="text-xs text-gray-500">
              {completed}/{visits.length} abgeschlossen
            </span>
          </div>
          <div className="py-1">
            {visits.length === 0 ? (
              <EmptyListArea
                icon={<CalendarOff className="w-8 h-8" />}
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
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
            <h2 className="text-[10px] font-normal text-gray-500 uppercase tracking-[0.08em]">
              Offene Aufgaben
            </h2>
            <span className="text-xs text-gray-500">{openTasks.length} offen</span>
          </div>
          <div className="py-1">
            {MOCK_TASKS.length === 0 ? (
              <EmptyListArea
                icon={<CheckSquare className="w-8 h-8" />}
                title="Keine offenen Aufgaben"
                subtitle="Aktuell sind keine Aufgaben offen"
              />
            ) : (
              MOCK_TASKS.map((t) => <CompactTaskRow key={t.id} task={t} />)
            )}
          </div>
        </div>
      </div>

      {/* Sidebar-Schnellinfo (V7) */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="px-4 py-3 border-b border-gray-200">
          <h2 className="text-[10px] font-normal text-gray-500 uppercase tracking-[0.08em]">
            Schnellinfo
          </h2>
        </div>
        <EmptyListArea
          icon={<Info className="w-8 h-8" />}
          title="Keine Schnellinfos"
          subtitle="Aktuelle Hinweise und Infos erscheinen hier"
        />
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="px-4 py-3 border-b border-gray-200">
            <h2 className="text-[10px] font-normal text-gray-500 uppercase tracking-[0.08em]">
              Meldungen
            </h2>
          </div>
          <div className="divide-y divide-gray-100">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className={`px-4 py-3 text-sm flex items-start gap-3 ${
                  alert.type === "late"
                    ? "bg-accent-50"
                    : alert.type === "synced"
                      ? "bg-success-50"
                      : ""
                }`}
              >
                <span
                  className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${
                    alert.type === "late" ? "bg-accent-500" : "bg-success-500"
                  }`}
                />
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{alert.message}</p>
                  <p className="text-xs text-gray-500">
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
    completed: "bg-success-50 border-l-success-500",
    active: "bg-primary-50 border-l-primary-500",
    late: "bg-accent-50 border-l-accent-500",
    pending: "bg-gray-50 border-l-gray-300",
  };
  const statusLabel: Record<GFVisitBlock["status"], string> = {
    completed: "✓ Abgeschlossen",
    active: "→ Aktiv",
    late: "⚠ Verspätet",
    pending: "○ Ausstehend",
  };
  const statusBadge: Record<GFVisitBlock["status"], string> = {
    completed: "bg-success-200 text-success-900",
    active: "bg-primary-200 text-primary-900",
    late: "bg-accent-200 text-accent-900",
    pending: "bg-gray-200 text-gray-900",
  };

  const priorityLabel: Record<TaskItem["priority"], string> = {
    high: "Hoch",
    medium: "Mittel",
    low: "Niedrig",
  };
  const priorityStyle: Record<TaskItem["priority"], string> = {
    high: "bg-accent-100 text-accent-800",
    medium: "bg-yellow-100 text-yellow-800",
    low: "bg-gray-100 text-gray-700",
  };

  return (
    <div className="p-4 sm:p-6 grid grid-rows-[auto_auto] lg:grid-rows-1 lg:grid-cols-2 gap-6 h-full">
      {/* Grid 1: Tours */}
      <ResizablePanel title={`Touren-Einsätze heute (${visits.length})`}>
        <div className="divide-y divide-gray-100">
          {visits.length === 0 && (
            <EmptyListArea
              icon={<CalendarOff className="w-8 h-8" />}
              title="Keine Touren heute"
              subtitle="Es sind keine Touren für heute geplant"
            />
          )}
          {visits.map((visit) => (
            <button
              key={visit.id}
              type="button"
              aria-label="Einsatz anzeigen"
              onClick={() => onVisitClick(visit)}
              className="w-full text-left p-3 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-gray-900 text-sm">
                    Klient …{visit.patientId.slice(-6)}
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">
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
        <div className="divide-y divide-gray-100">
          {reassessmentTasks.length > 0
            ? reassessmentTasks.map((task) => {
                const isDone = task.status === "completed";
                return (
                  <div key={task.id} className={`p-4 ${isDone ? "opacity-50" : ""}`}>
                    <div className="flex items-start gap-3">
                      <button
                        key={task.id}
                        type="button"
                        aria-label={
                          taskDone[task.id] ? "Als offen markieren" : "Als erledigt markieren"
                        }
                        className={`mt-0.5 w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                          taskDone[task.id]
                            ? "bg-success-500 border-success-500"
                            : "border-gray-300 hover:border-primary-400"
                        }`}
                        onClick={() => {}}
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
                            className={`text-sm font-semibold text-gray-900 ${isDone ? "line-through" : ""}`}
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
                        <p className="text-xs text-gray-500 mt-1 leading-relaxed">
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
                          : "border-gray-300 hover:border-primary-400"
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
                          className={`text-sm font-semibold text-gray-900 ${taskDone[task.id] ? "line-through" : ""}`}
                        >
                          {task.title}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {task.dueTime && (
                            <span className="text-xs text-gray-4000">{task.dueTime}</span>
                          )}
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded ${priorityStyle[task.priority]}`}
                          >
                            {priorityLabel[task.priority]}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1 leading-relaxed">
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
  const [notifOpen, setNotifOpen] = useState(false);

  const handleVisitClick = useCallback((visit: GFVisitBlock) => {
    setSelectedVisit(visit);
  }, []);

  const tabs: { id: Tab; label: string }[] = [
    { id: "dashboard", label: "Dashboard" },
    { id: "tagesplan", label: "Mein Tag" },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brand-mist flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-mist flex flex-col">
      {isLoading && (
        <div className="flex items-center justify-center h-16 bg-brand-mist border-b border-gray-200">
          <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
          <span className="ml-2 text-sm text-gray-500">Laden…</span>
        </div>
      )}
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 sm:px-6">
        <div className="flex items-center justify-between py-3">
          <h1 className="text-h2 font-semibold text-gray-900">Dashboard</h1>
          <div className="flex items-center gap-3">
            {/* Notification bell (V7) */}
            <div className="relative">
              <button
                type="button"
                className="relative p-1.5 rounded-md hover:bg-gray-100 transition-colors"
                aria-label="Benachrichtigungen"
                onClick={() => setNotifOpen((o) => !o)}
              >
                <Bell className="w-5 h-5 text-gray-500" />
              </button>
              {notifOpen && (
                // biome-ignore lint/a11y/useKeyWithClickEvents: outside-click backdrop
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setNotifOpen(false)}
                  role="presentation"
                />
              )}
              {notifOpen && (
                <div className="absolute right-0 top-9 w-72 bg-white border border-gray-200 rounded-lg shadow-lg z-30">
                  <div className="px-4 py-2.5 border-b border-gray-100">
                    <p className="text-xs font-semibold text-gray-700 uppercase tracking-wide">
                      Benachrichtigungen
                    </p>
                  </div>
                  <EmptyListArea
                    icon={<Bell className="w-8 h-8" />}
                    title="Keine Benachrichtigungen"
                    subtitle="Du bist auf dem neuesten Stand"
                  />
                </div>
              )}
            </div>
            <div
              className={`w-2 h-2 rounded-full ${sseConnected ? "bg-success-500" : "bg-gray-300"}`}
            />
            <span className="text-caption text-gray-600">{sseConnected ? "Live" : "Offline"}</span>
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

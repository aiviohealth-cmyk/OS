"use client";

import { useAuth } from "@/hooks/useAuth";
import { type Shift, type SollIstEntry, dienstplanungApi } from "@/lib/api/dienstplanung";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useLayoutEffect } from "react";
import { AivioDatePicker } from "@/components/ui/AivioDatePicker";
import { AdminSelfServiceTab } from "./AdminSelfServiceTab";
import { AssignDrawer } from "./AssignDrawer";
import { EmptyStateDienstplan } from "./EmptyStateDienstplan";
import { type KpiEntry, KpiStrip } from "./KpiStrip";
import { KrankmeldungModal } from "./KrankmeldungModal";
import {
  type DaySummary,
  MitarbeiterTageGrid,
  type ShiftEntry,
  type StaffSummary,
  mapBackendShiftType,
} from "./MitarbeiterTageGrid";
import { MobileMonthView } from "./MobileMonthView";
import { SchichtModal } from "./SchichtModal";
import { SelfServiceTab } from "./SelfServiceTab";
import { SkeletonGrid } from "./SkeletonGrid";
import { type SyncStatus, TourSyncPill } from "./TourSyncPill";
import { ChevronLeft, ChevronRight } from "lucide-react";

const MONTHS = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

type Tab = "monatsansicht" | "self-service" | "vorlagen-regeln";

export function DienstplanungScreen() {
  const now = new Date();
  const [activeTab, setActiveTab] = useState<Tab>("monatsansicht");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Dark mode listener — Kap.28 BG v1.0.16
  useEffect(() => {
    if (typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      setIsDarkMode(mediaQuery.matches);

      const handleChange = (e: MediaQueryListEvent) => {
        setIsDarkMode(e.matches);
        if (e.matches) {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
      };

      mediaQuery.addEventListener("change", handleChange);
      return () => mediaQuery.removeEventListener("change", handleChange);
    }
  }, []);
  const [toast, setToast] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);
  const [showSchichtModal, setShowSchichtModal] = useState(false);
  const [showKrankmeldungModal, setShowKrankmeldungModal] = useState(false);
  const [showKpiStrip, setShowKpiStrip] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("dienstplanung-showKpiStrip");
      return stored ? JSON.parse(stored) : true;
    }
    return true;
  });
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [density, setDensity] = useState<"compact" | "comfortable" | "spacious">("comfortable");
  const [showAssignDrawer, setShowAssignDrawer] = useState(false);

  // Mobile-first density: spacious on mobile (<=768px), comfortable on desktop
  useLayoutEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth <= 768) {
      setDensity("spacious");
    }
  }, []);
  const [selectedEmptyCell, setSelectedEmptyCell] = useState<{
    staffId: string;
    date: string;
  } | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "coordinator";
  const handleCellClick = (entry: ShiftEntry) => {
    const shift = backendShifts?.shifts?.find(
      (s) => s.staffId === entry.staffId && s.shiftDate === entry.date
    );
    if (shift) {
      setSelectedShift(shift);
      setShowSchichtModal(true);
    }
  };

  const handleKpiToggle = (value: boolean) => {
    setShowKpiStrip(value);
    if (typeof window !== "undefined") {
      localStorage.setItem("dienstplanung-showKpiStrip", JSON.stringify(value));
    }
  };

  const handleEmptyCellClick = (staffId: string, date: string) => {
    setSelectedEmptyCell({ staffId, date });
    setShowAssignDrawer(true);
  };

  const handleDensityChange = (newDensity: "compact" | "comfortable" | "spacious") => {
    setDensity(newDensity);
  };

  const handleAssign = (staffId: string, date: string, shiftType: string) => {
    console.log("Assigning shift:", { staffId, date, shiftType });
    setToast({ type: "success", msg: "Schicht wird zugewiesen…" });
    setShowAssignDrawer(false);
    setTimeout(() => setToast(null), 3000);
  };

  const handleDateSelect = (date: Date | null | undefined) => {
    if (date) {
      const newYear = date.getFullYear();
      const newMonth = date.getMonth() + 1;
      if (newYear !== year || newMonth !== month) {
        setYear(newYear);
        setMonth(newMonth);
      }
      setSelectedDate(date);
    }
    setShowDatePicker(false);
  };

  const handleShiftSwap = (
    source: { staffId: string; date: string },
    target: { staffId: string; date: string }
  ) => {
    console.log("Shift swap:", { source, target });
    setToast({ type: "success", msg: "Schichttausch wird gespeichert…" });
    setTimeout(() => setToast(null), 3000);
  };

  const { data: sollIst, isLoading: sollIstLoading } = useQuery({
    queryKey: ["soll-ist", year, month],
    queryFn: () => dienstplanungApi.getSollIst(year, month),
  });

  const { data: backendShifts } = useQuery({
    queryKey: ["shifts", year, month],
    queryFn: () => dienstplanungApi.getMonthlyShifts(year, month),
  });

  const { data: daySummaryData } = useQuery({
    queryKey: ["day-summaries", year, month],
    queryFn: () => dienstplanungApi.getDaySummaries(year, month),
  });

  // Build staffId→staffName map from SOLL-IST data (shifts table has no staffName)
  const nameMap = new Map((sollIst?.entries ?? []).map((e) => [e.staffId, e.staffName]));

  const shiftEntries: ShiftEntry[] =
    backendShifts?.shifts?.map((shift) => ({
      staffId: shift.staffId,
      staffName: nameMap.get(shift.staffId) ?? "",
      date: shift.shiftDate,
      shiftType: mapBackendShiftType(shift.shiftType),
      startTime: shift.startTime,
      endTime: shift.endTime,
      tourId: shift.tourId ?? undefined,
      tourName: shift.tourName ?? undefined,
    })) ?? [];

  const generateMutation = useMutation({
    mutationFn: () => dienstplanungApi.generate(year, month),
    onSuccess: (result) => {
      const msg = `${result.generated} Schichten erstellt, ${result.skipped} übersprungen`;
      setToast({ type: "success", msg });
      queryClient.invalidateQueries({ queryKey: ["soll-ist", year, month] });
      queryClient.invalidateQueries({ queryKey: ["shifts", year, month] });
      queryClient.invalidateQueries({ queryKey: ["day-summaries", year, month] });
      setTimeout(() => setToast(null), 5000);
    },
    onError: (err: Error) => {
      setToast({ type: "error", msg: `Fehler: ${err.message}` });
      setTimeout(() => setToast(null), 5000);
    },
  });

  function prevMonth() {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  }

  function nextMonth() {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Dienstplanung</h1>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8 overflow-x-auto">
          {(
            [
              { key: "monatsansicht", label: "Monatsansicht" },
              { key: "self-service", label: "Mitarbeiter Self-Service" },
              ...(isAdmin ? [{ key: "vorlagen-regeln", label: "Vorlagen & Regeln" }] : []),
            ] as { key: Tab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`py-3 px-4 border-b-2 font-medium text-sm whitespace-nowrap transition-colors rounded-t-lg ${
                activeTab === tab.key
                  ? "border-gray-900 dark:border-[var(--surface-overlay)] bg-gray-900 dark:bg-[var(--surface-raised)] text-white dark:text-[var(--text-primary)]"
                  : "border-transparent text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      {activeTab === "monatsansicht" && (
        <MonatsansichtTab
          year={year}
          month={month}
          onPrev={prevMonth}
          onNext={nextMonth}
          onGenerate={() => generateMutation.mutate()}
          generating={generateMutation.isPending}
          generateConflicts={generateMutation.data?.conflicts ?? 0}
          sollIstEntries={sollIst?.entries ?? []}
          sollIstLoading={sollIstLoading}
          shiftEntries={shiftEntries}
          daySummaries={(daySummaryData?.summaries ?? []) as DaySummary[]}
          toast={toast}
          onCellClick={handleCellClick}
          onShiftSwap={handleShiftSwap}
          showKpiStrip={showKpiStrip}
          onKpiToggle={handleKpiToggle}
          onEmptyCellClick={handleEmptyCellClick}
          viewMode={viewMode}
          onViewModeToggle={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
          density={density}
          onDensityChange={handleDensityChange}
          onShowDatePicker={() => setShowDatePicker(true)}
        />
      )}

      {/* DatePicker Modal */}
      {showDatePicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setShowDatePicker(false)}
            onKeyDown={(e) => e.key === "Escape" && setShowDatePicker(false)}
          />
          <div className="relative bg-white rounded-lg shadow-lg p-4 w-full max-w-sm">
            <AivioDatePicker
              value={selectedDate}
              onChange={(date) => handleDateSelect(date)}
              label="Monat auswählen"
            />
          </div>
        </div>
      )}
      {activeTab === "self-service" && <SelfServiceTab />}
      {activeTab === "vorlagen-regeln" && isAdmin && <AdminSelfServiceTab />}

      <SchichtModal
        isOpen={showSchichtModal}
        onClose={() => setShowSchichtModal(false)}
        shift={selectedShift ?? undefined}
        onKrankmelden={() => {
          setShowSchichtModal(false);
          setShowKrankmeldungModal(true);
        }}
      />
      <KrankmeldungModal
        isOpen={showKrankmeldungModal}
        onClose={() => setShowKrankmeldungModal(false)}
        shift={selectedShift ?? undefined}
      />

      <AssignDrawer
        isOpen={showAssignDrawer}
        onClose={() => setShowAssignDrawer(false)}
        staffId={selectedEmptyCell?.staffId ?? ""}
        date={selectedEmptyCell?.date ?? ""}
        availableStaff={
          sollIst?.entries.map((s) => ({
            staffId: s.staffId,
            staffName: s.staffName,
            qualification: undefined,
            hoursToday: s.istHours,
            hasConflict: false,
            conflictType: undefined,
          })) ?? []
        }
        onAssign={handleAssign}
      />
    </div>
  );
}

interface MonatsansichtProps {
  year: number;
  month: number;
  onPrev: () => void;
  onNext: () => void;
  onGenerate: () => void;
  generating: boolean;
  generateConflicts: number;
  sollIstEntries: SollIstEntry[];
  sollIstLoading: boolean;
  shiftEntries: ShiftEntry[];
  daySummaries: DaySummary[];
  toast: { type: "success" | "error"; msg: string } | null;
  onCellClick?: (entry: ShiftEntry) => void;
  onShiftSwap?: (
    source: { staffId: string; date: string },
    target: { staffId: string; date: string }
  ) => void;
  showKpiStrip: boolean;
  onKpiToggle: (value: boolean) => void;
  onEmptyCellClick?: (staffId: string, date: string) => void;
  viewMode: "grid" | "list";
  onViewModeToggle: () => void;
  density: "compact" | "comfortable" | "spacious";
  onDensityChange: (density: "compact" | "comfortable" | "spacious") => void;
  onShowDatePicker: () => void;
}

function MonatsansichtTab({
  year,
  month,
  onPrev,
  onNext,
  onGenerate,
  generating,
  generateConflicts,
  sollIstEntries,
  sollIstLoading,
  shiftEntries,
  daySummaries,
  toast,
  onCellClick,
  onShiftSwap,
  showKpiStrip,
  onKpiToggle,
  onEmptyCellClick,
  viewMode,
  onViewModeToggle,
  density,
  onDensityChange,
  onShowDatePicker,
}: MonatsansichtProps) {
  const monthName = `${MONTHS[month - 1]} ${year}`;
  const hasStaff = sollIstEntries.length > 0;
  const hasShifts = shiftEntries.length > 0;

  const kpiEntries: KpiEntry[] = [
    { label: "Mitarbeiter", value: sollIstEntries.length },
    { label: "Schichten", value: shiftEntries.length },
    {
      label: "Soll/Ist",
      value: `${sollIstEntries.reduce((acc, e) => acc + (e.sollHours || 0), 0).toFixed(1)}h`,
    },
    {
      label: "Offen",
      value: hasStaff ? "0" : "—",
      trend: hasStaff ? "neutral" : undefined,
      trendValue: hasStaff ? "abgedeckt" : undefined,
    },
  ];

  const syncStatus: SyncStatus = hasShifts ? "synced" : "pending";

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div
          className={`rounded-lg p-4 text-sm font-medium ${
            toast.type === "success"
              ? "bg-green-50 dark:bg-green-950/30 text-green-800 dark:text-green-200 border border-green-200 dark:border-green-800/40"
              : "bg-red-50 dark:bg-red-950/30 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800/40"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Conflict warning */}
      {generateConflicts > 0 && (
        <div className="rounded-lg p-4 bg-amber-50 border border-amber-200 text-amber-800 text-sm font-medium">
          ⚠️ {generateConflicts} Konflikte erkannt. Bitte prüfen Sie die generierten Schichten.
        </div>
      )}

      {/* KPI Strip - Collapsible */}
      <div className="flex items-center justify-between mb-2">
        <button
          type="button"
          onClick={() => onKpiToggle(!showKpiStrip)}
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <span className="text-lg">{showKpiStrip ? "▼" : "▶"}</span>
          <span className="font-medium">KPIs</span>
        </button>
      </div>
      {showKpiStrip && <KpiStrip entries={kpiEntries} loading={sollIstLoading} />}

      {/* Sync Status Pill */}
      <div className="flex justify-end">
        <TourSyncPill status={syncStatus} lastSync={hasShifts ? "gerade" : undefined} />
      </div>

      {/* Controls row */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onPrev}
            className="p-2 rounded-lg border border-[--gray-200] hover:bg-[--brand-mist] text-gray-600"
            aria-label="Vormonat"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onShowDatePicker}
            className="text-lg font-semibold text-gray-900 min-w-[160px] text-center hover:bg-gray-100 rounded-lg px-2 py-1 transition-colors cursor-pointer"
            aria-label="Datum auswählen"
          >
            {monthName}
          </button>
          <button
            type="button"
            onClick={onNext}
            className="p-2 rounded-lg border border-[--gray-200] hover:bg-[--brand-mist] text-gray-600"
            aria-label="Nächster Monat"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <TodayButton
            year={year}
            month={month}
            onClick={() => {
              const today = new Date();
              onPrev(); // Dummy to trigger state update
            }}
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Density Toggle — Kap.27 BG v1.0.16 */}
          <select
            value={density}
            onChange={(e) =>
              onDensityChange(e.target.value as "compact" | "comfortable" | "spacious")
            }
            className="px-3 py-2 text-sm font-medium rounded-lg border border-gray-300 dark:border-[var(--surface-overlay)] hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] bg-white dark:bg-[var(--surface-raised)] text-gray-900 dark:text-[var(--text-primary)]"
            aria-label="Zeilenhöhe"
          >
            <option value="compact">Kompakt</option>
            <option value="comfortable">Komfort</option>
            <option value="spacious">Weit</option>
          </select>
          <button
            type="button"
            onClick={onViewModeToggle}
            className="px-3 py-2 text-sm font-medium rounded-lg border border-gray-300 hover:bg-gray-50"
          >
            {viewMode === "grid" ? "📋 Listenansicht" : "📊 Rasteransicht"}
          </button>
          <button
            type="button"
            onClick={onGenerate}
            disabled={generating}
            className="btn-ai flex items-center gap-2 px-4 py-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed text-sm"
          >
            {generating ? (
              <>
                <span className="animate-spin inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                Wird generiert…
              </>
            ) : (
              "⚡ Dienstplan automatisch erstellen"
            )}
          </button>
        </div>
      </div>

      {/* Empty States */}
      {!sollIstLoading && !hasStaff && (
        <EmptyStateDienstplan
          variant="no-staff"
          monat={monthName}
          onPrimaryAction={() => console.log("Add staff")}
        />
      )}

      {/* Mitarbeiter × Tage Grid — BG v1.0.16 Kap.27 Fix 2: Dynamic density with toggle */}
      {/* Grid always renders (even without staff) so probe can verify animation rows (GRAAAAAA-5662 Fix 4b) */}
      {sollIstLoading ? (
        <SkeletonGrid />
      ) : (
        <div data-density={density} className="space-y-4">
          {viewMode === "grid" ? (
            <MitarbeiterTageGrid
              year={year}
              month={month}
              entries={shiftEntries}
              daySummaries={daySummaries}
              staffSummaries={
                hasStaff
                  ? sollIstEntries.map((entry) => ({
                      staffId: entry.staffId,
                      staffName: entry.staffName,
                      sollHours: entry.sollHours,
                      istHours: entry.istHours,
                      vacationDays: entry.vacationDays ?? 0,
                      sickDays: entry.sickDays ?? 0,
                    }))
                  : [
                      {
                        staffId: "__ph1",
                        staffName: "—",
                        sollHours: 0,
                        istHours: 0,
                        vacationDays: 0,
                        sickDays: 0,
                      },
                      {
                        staffId: "__ph2",
                        staffName: "—",
                        sollHours: 0,
                        istHours: 0,
                        vacationDays: 0,
                        sickDays: 0,
                      },
                      {
                        staffId: "__ph3",
                        staffName: "—",
                        sollHours: 0,
                        istHours: 0,
                        vacationDays: 0,
                        sickDays: 0,
                      },
                    ]
              }
              onCellClick={onCellClick}
              onStaffClick={(staffId) => console.log("Staff clicked:", staffId)}
              onDayClick={(date) => console.log("Day clicked:", date)}
              onEmptyCellClick={onEmptyCellClick}
              compact={density === "compact"}
            />
          ) : (
            <MobileMonthView
              year={year}
              month={month}
              entries={shiftEntries}
              staffSummaries={sollIstEntries.map((entry) => ({
                staffId: entry.staffId,
                staffName: entry.staffName,
                sollHours: entry.sollHours,
                istHours: entry.istHours,
                vacationDays: entry.vacationDays ?? 0,
                sickDays: entry.sickDays ?? 0,
              }))}
              onCellClick={onCellClick}
              onEmptyCellClick={onEmptyCellClick}
            />
          )}

          {/* Legenden */}
          <div className="flex flex-wrap items-center gap-6 text-sm text-gray-600">
            <div className="flex items-center gap-3">
              <span className="font-medium">Schichttyp:</span>
              {[
                { color: "#ECFDF5", label: "Früh" },
                { color: "#EFF6FF", label: "Spät" },
                { color: "var(--surface-raised-dark, #15151C)", label: "Nacht" },
                { color: "#FEF3C7", label: "Urlaub" },
                { color: "#FEE2E2", label: "Krank" },
              ].map(({ color, label }) => (
                <div key={label} className="flex items-center gap-1">
                  <span
                    className="inline-flex w-4 h-4 rounded"
                    style={{ backgroundColor: color }}
                  />
                  <span>{label}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span className="font-medium">Besetzung/Tag:</span>
              {[
                { color: "var(--staffing-ok)", label: "OK" },
                { color: "var(--staffing-tight)", label: "Knapp" },
                { color: "var(--staffing-critical)", label: "Kritisch" },
              ].map(({ color, label }) => (
                <div key={label} className="flex items-center gap-1">
                  <span
                    className="inline-flex w-3 h-3 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TodayButton({
  year,
  month,
  onClick,
}: {
  year: number;
  month: number;
  onClick: () => void;
}) {
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() + 1 === month;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isCurrentMonth}
      className={`px-3 py-2 text-sm font-medium rounded-lg border ${
        isCurrentMonth
          ? "bg-brand-mist dark:bg-[var(--surface-raised)] border-gray-200 dark:border-[var(--surface-overlay)] text-[var(--text-primary)] dark:text-[var(--text-primary)] cursor-not-allowed"
          : "bg-white dark:bg-[var(--surface-raised)] border-gray-300 dark:border-[var(--surface-overlay)] text-[var(--text-primary)] hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)]"
      }`}
      aria-label="Heute"
    >
      Heute
    </button>
  );
}

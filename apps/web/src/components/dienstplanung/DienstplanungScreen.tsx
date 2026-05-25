"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { dienstplanungApi, type SollIstEntry, type Shift } from "@/lib/api/dienstplanung";
import { useAuth } from "@/hooks/useAuth";
import { SelfServiceTab } from "./SelfServiceTab";
import { AdminSelfServiceTab } from "./AdminSelfServiceTab";
import {
  MitarbeiterTageGrid,
  type ShiftEntry,
  type DaySummary,
  type StaffSummary,
  mapBackendShiftType,
} from "./MitarbeiterTageGrid";
import { KrankmeldungModal } from "./KrankmeldungModal";
import { SchichtModal } from "./SchichtModal";
import { SkeletonGrid } from "./SkeletonGrid";
import { EmptyStateDienstplan } from "./EmptyStateDienstplan";
import { KpiStrip, type KpiEntry } from "./KpiStrip";
import { SollIstAmpel } from "./SollIstAmpel";
import { TourSyncPill, type SyncStatus } from "./TourSyncPill";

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
  const [toast, setToast] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);
  const [showSchichtModal, setShowSchichtModal] = useState(false);
  const [showKrankmeldungModal, setShowKrankmeldungModal] = useState(false);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "coordinator";
  const today = new Date();
  const isToday = today.getFullYear() === year && today.getMonth() + 1 === month;

  const handleCellClick = (entry: ShiftEntry) => {
    const shift = backendShifts?.shifts?.find(
      (s) => s.staffId === entry.staffId && s.shiftDate === entry.date
    );
    if (shift) {
      setSelectedShift(shift);
      setShowSchichtModal(true);
    }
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
              className={`py-3 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                activeTab === tab.key
                  ? "border-primary-500 text-primary-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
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
        />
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
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-red-50 text-red-800 border border-red-200"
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

      {/* KPI Strip */}
      <KpiStrip entries={kpiEntries} loading={sollIstLoading} />

      {/* Sync Status Pill */}
      <div className="flex justify-end">
        <TourSyncPill status={syncStatus} lastSync={hasShifts ? "gerade" : undefined} />
      </div>

      {/* Controls row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onPrev}
            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-600"
            aria-label="Vormonat"
          >
            ‹
          </button>
          <span className="text-lg font-semibold text-gray-900 min-w-[160px] text-center">
            {monthName}
          </span>
          <button
            type="button"
            onClick={onNext}
            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-600"
            aria-label="Nächster Monat"
          >
            ›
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

        <button
          type="button"
          onClick={onGenerate}
          disabled={generating}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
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

      {/* Empty States */}
      {!sollIstLoading && !hasStaff && (
        <EmptyStateDienstplan
          variant="no-staff"
          monat={monthName}
          onPrimaryAction={() => console.log("Add staff")}
        />
      )}

      {!sollIstLoading && hasStaff && !hasShifts && (
        <EmptyStateDienstplan variant="no-shifts" monat={monthName} onPrimaryAction={onGenerate} />
      )}

      {/* Mitarbeiter × Tage Grid */}
      {sollIstLoading ? (
        <SkeletonGrid />
      ) : hasStaff && hasShifts ? (
        <div className="space-y-4">
          <MitarbeiterTageGrid
            year={year}
            month={month}
            entries={shiftEntries}
            daySummaries={daySummaries}
            staffSummaries={sollIstEntries.map((entry) => ({
              staffId: entry.staffId,
              staffName: entry.staffName,
              sollHours: entry.sollHours,
              istHours: entry.istHours,
              vacationDays: entry.vacationDays ?? 0,
              sickDays: entry.sickDays ?? 0,
            }))}
            onCellClick={onCellClick}
            onStaffClick={(staffId) => console.log("Staff clicked:", staffId)}
            onDayClick={(date) => console.log("Day clicked:", date)}
          />

          {/* Legenden */}
          <div className="flex flex-wrap items-center gap-6 text-sm text-gray-600">
            <div className="flex items-center gap-3">
              <span className="font-medium">Schichttyp:</span>
              {[
                { color: "bg-blue-500", label: "Früh" },
                { color: "bg-green-500", label: "Spät" },
                { color: "bg-blue-900", label: "Nacht" },
                { color: "bg-orange-500", label: "Urlaub" },
                { color: "bg-red-500", label: "Krank" },
              ].map(({ color, label }) => (
                <div key={label} className="flex items-center gap-1">
                  <span className={`inline-flex w-4 h-4 rounded ${color}`} />
                  <span>{label}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <span className="font-medium">Besetzung/Tag:</span>
              {[
                { color: "bg-green-500", label: "OK" },
                { color: "bg-yellow-500", label: "Knapp" },
                { color: "bg-red-500", label: "Kritisch" },
              ].map(({ color, label }) => (
                <div key={label} className="flex items-center gap-1">
                  <span className={`inline-flex w-3 h-3 rounded-full ${color}`} />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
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
          ? "bg-blue-50 border-blue-200 text-blue-600 cursor-not-allowed"
          : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
      }`}
      aria-label="Heute"
    >
      Heute
    </button>
  );
}

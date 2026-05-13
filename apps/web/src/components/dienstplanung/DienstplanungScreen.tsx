"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { dienstplanungApi, type SollIstEntry } from "@/lib/api/dienstplanung";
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

type Tab = "monatsansicht" | "self-service" | "admin";

export function DienstplanungScreen() {
  const now = new Date();
  const [activeTab, setActiveTab] = useState<Tab>("monatsansicht");
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [toast, setToast] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "coordinator";

  const { data: sollIst, isLoading: sollIstLoading } = useQuery({
    queryKey: ["soll-ist", year, month],
    queryFn: () => dienstplanungApi.getSollIst(year, month),
  });

  const { data: backendShifts } = useQuery({
    queryKey: ["shifts", year, month],
    queryFn: async () => {
      const token = typeof window !== "undefined" ? localStorage.getItem("auth-token") : null;
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/api/v1/shifts/month/${year}/${month}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }
      );
      if (!res.ok) throw new Error("Failed to fetch shifts");
      return res.json();
    },
  });

  const shiftEntries: ShiftEntry[] =
    backendShifts?.shifts?.map((shift: any) => ({
      staffId: shift.staffId,
      staffName: shift.staffName || "",
      date: shift.shiftDate,
      shiftType: mapBackendShiftType(shift.shiftType),
      startTime: shift.startTime,
      endTime: shift.endTime,
      tourId: shift.tourId,
      tourName: shift.tourName,
      patientCount: shift.patientCount,
    })) ?? [];

  const generateMutation = useMutation({
    mutationFn: () => dienstplanungApi.generate(year, month),
    onSuccess: (result) => {
      const msg = `${result.generated} Schichten erstellt, ${result.skipped} übersprungen`;
      setToast({ type: "success", msg });
      queryClient.invalidateQueries({ queryKey: ["soll-ist", year, month] });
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
              ...(isAdmin ? [{ key: "admin", label: "Admin" }] : []),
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
          toast={toast}
        />
      )}
      {activeTab === "self-service" && <SelfServiceTab />}
      {activeTab === "admin" && isAdmin && <AdminSelfServiceTab />}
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
  toast: { type: "success" | "error"; msg: string } | null;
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
  toast,
}: MonatsansichtProps) {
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
            {MONTHS[month - 1]} {year}
          </span>
          <button
            type="button"
            onClick={onNext}
            className="p-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-gray-600"
            aria-label="Nächster Monat"
          >
            ›
          </button>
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

      {/* Mitarbeiter × Tage Grid */}
      {sollIstLoading ? (
        <div className="bg-white rounded-xl shadow border border-gray-100 p-8 text-center text-gray-400">
          Wird geladen…
        </div>
      ) : (
        <div className="space-y-4">
          <MitarbeiterTageGrid
            year={year}
            month={month}
            entries={shiftEntries}
            daySummaries={[]}
            staffSummaries={sollIstEntries.map((entry) => ({
              staffId: entry.staffId,
              staffName: entry.staffName,
              sollHours: entry.sollHours,
              istHours: entry.istHours,
              vacationDays: 0,
              sickDays: 0,
            }))}
            onCellClick={(entry) => console.log("Cell clicked:", entry)}
            onStaffClick={(staffId) => console.log("Staff clicked:", staffId)}
            onDayClick={(date) => console.log("Day clicked:", date)}
          />

          {/* Ampel-Legende */}
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <span className="font-medium">Farbkodierung:</span>
            <div className="flex items-center gap-2">
              <span className="inline-flex w-6 h-6 rounded bg-blue-500 text-white text-xs items-center justify-center font-bold">
                F
              </span>
              <span>Früh</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex w-6 h-6 rounded bg-green-500 text-white text-xs items-center justify-center font-bold">
                S
              </span>
              <span>Spät</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex w-6 h-6 rounded bg-blue-900 text-white text-xs items-center justify-center font-bold">
                N
              </span>
              <span>Nacht</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex w-6 h-6 rounded bg-orange-500 text-white text-xs items-center justify-center font-bold">
                U
              </span>
              <span>Urlaub</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex w-6 h-6 rounded bg-red-500 text-white text-xs items-center justify-center font-bold">
                K
              </span>
              <span>Krank</span>
            </div>
          </div>

          {/* Ampel-Legende */}
          <div className="flex items-center gap-4 text-sm text-gray-600">
            <span className="font-medium">Ampel-Status:</span>
            <div className="flex items-center gap-1">
              <span className="inline-flex w-3 h-3 rounded-full bg-green-500" />
              <span>≥ SOLL − 2h</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="inline-flex w-3 h-3 rounded-full bg-yellow-500" />
              <span>SOLL − 2h bis − 8h</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="inline-flex w-3 h-3 rounded-full bg-red-500" />
              <span>&lt; SOLL − 8h</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

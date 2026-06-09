"use client";

import { useStaff } from "@/hooks/useStaff";
import {
  type Shift,
  type ShiftType,
  type SollIstEntry,
  dienstplanungApi,
} from "@/lib/api/dienstplanung";
import { useQuery } from "@tanstack/react-query";

const SHIFT_TYPE_COLORS: Record<ShiftType, string> = {
  morning: "text-white",
  afternoon: "text-white",
  evening: "text-white",
  night: "text-white",
  on_call: "text-white",
  custom: "text-white",
};

const SHIFT_TYPE_BG_COLORS: Record<ShiftType, string> = {
  morning: "var(--shift-early)",
  afternoon: "var(--shift-late)",
  evening: "var(--shift-night)",
  night: "var(--shift-night)",
  on_call: "var(--shift-night)",
  custom: "var(--shift-early)",
};

const SHIFT_TYPE_LABELS: Record<ShiftType, string> = {
  morning: "Früh",
  afternoon: "Spät",
  evening: "Abend",
  night: "Nacht",
  on_call: "RD",
  custom: "Sonder",
};

interface ShiftGridProps {
  year: number;
  month: number;
  onCellClick?: (staffId: string, date: string, shift?: Shift) => void;
  sollIstEntries?: SollIstEntry[];
  compact?: boolean;
}

export function ShiftGrid({
  year,
  month,
  onCellClick,
  sollIstEntries = [],
  compact = false,
}: ShiftGridProps) {
  const { staff: staffMembers } = useStaff();
  const daysInMonth = new Date(year, month, 0).getDate();

  const { data: shiftsData, isLoading } = useQuery({
    queryKey: ["monthly-shifts", year, month],
    queryFn: () => dienstplanungApi.getMonthlyShifts(year, month),
  });

  const sollIstMap = new Map<string, SollIstEntry>();
  for (const entry of sollIstEntries) {
    sollIstMap.set(entry.staffId, entry);
  }

  const shiftsByStaffAndDate = new Map<string, Map<string, Shift>>();

  if (shiftsData?.shifts) {
    for (const shift of shiftsData.shifts) {
      if (!shiftsByStaffAndDate.has(shift.staffId)) {
        shiftsByStaffAndDate.set(shift.staffId, new Map());
      }
      shiftsByStaffAndDate.get(shift.staffId)!.set(shift.shiftDate, shift);
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-400">Wird geladen...</div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[var(--surface-raised)] rounded-xl shadow border border-gray-100 dark:border-[var(--surface-overlay)] overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-100 dark:border-[var(--surface-overlay)]">
        <h2 className="text-base font-semibold text-gray-900 dark:text-[var(--text-primary)]">
          Dienstplan{" "}
          {new Date(year, month - 1).toLocaleDateString("de-DE", {
            month: "long",
            year: "numeric",
          })}
        </h2>
      </div>

      {/* Grid Container - horizontal scrollable */}
      <div className="overflow-x-auto">
        <div className="min-w-max p-6">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                {/* Empty corner cell */}
                <th className="sticky left-0 z-10 bg-gray-50 dark:bg-[var(--surface-overlay)] border-r border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-3 text-left text-sm font-medium text-gray-500 dark:text-gray-400 w-48 min-w-[12rem]">
                  {compact ? "Mit" : "Mitarbeiter"}
                </th>
                {/* Day headers */}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const date = new Date(year, month - 1, i + 1);
                  const dayName = date.toLocaleDateString("de-DE", { weekday: "short" });
                  const dayNum = i + 1;
                  const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                  const key = `header-${i}`;

                  return (
                    <th
                      key={key}
                      className={`border-b border-r border-gray-200 dark:border-[var(--surface-overlay)] px-2 py-3 text-center text-xs font-medium min-w-[3.5rem] ${
                        isWeekend
                          ? "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400"
                          : "bg-gray-50 dark:bg-[var(--surface-overlay)] text-gray-500 dark:text-gray-400"
                      }`}
                    >
                      <div className="font-medium">{dayName.substring(0, 1)}</div>
                      <div className="text-base">{dayNum}</div>
                    </th>
                  );
                })}
                {/* SOLL/IST header columns */}
                {compact ? null : (
                  <>
                    <th className="border-b border-l border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 bg-brand-mist min-w-[4rem]">
                      SOLL (h)
                    </th>
                    <th className="border-b border-l border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 bg-green-50 dark:bg-green-950/30 min-w-[4rem]">
                      IST (h)
                    </th>
                    <th className="border-b border-l border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-[var(--surface-overlay)] min-w-[4rem]">
                      Diff
                    </th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {staffMembers.map((staff, rowIndex) => (
                <tr
                  key={staff.id}
                  className={
                    rowIndex % 2 === 0
                      ? "bg-white dark:bg-[var(--surface-raised)]"
                      : "bg-gray-50 dark:bg-[var(--surface-overlay)]"
                  }
                >
                  {/* Staff name column - sticky left */}
                  <td className="sticky left-0 z-10 border-r border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-3 bg-inherit">
                    <div className="font-medium text-gray-900 dark:text-[var(--text-primary)] text-sm">
                      {staff.name}
                    </div>
                    {compact ? null : (
                      <div className="text-xs text-gray-500 dark:text-gray-400">{staff.title}</div>
                    )}
                  </td>

                  {/* Day cells */}
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const day = i + 1;
                    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                    const shift = shiftsByStaffAndDate.get(staff.id)?.get(date);
                    const key = `cell-${staff.id}-${day}`;

                    return (
                      <td key={key} className="border-r border-b border-gray-200 p-1">
                        <button
                          type="button"
                          className={`w-full h-full min-h-[2.5rem] cursor-pointer hover:bg-brand-mist transition-colors text-left ${compact ? "min-h-[2rem]" : ""}`}
                          onClick={() => onCellClick?.(staff.id, date, shift)}
                        >
                          {shift ? (
                            <div
                              className={`${SHIFT_TYPE_COLORS[shift.shiftType]} text-xs p-2 rounded shadow-sm h-full`}
                              style={{ backgroundColor: SHIFT_TYPE_BG_COLORS[shift.shiftType] }}
                            >
                              <div className="font-medium text-xs">
                                {SHIFT_TYPE_LABELS[shift.shiftType]}
                              </div>
                              {compact ? null : (
                                <div className="text-xs opacity-90">
                                  {shift.startTime}–{shift.endTime}
                                  <br />
                                  {shift.tourName || ""}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="h-full min-h-[2.5rem] flex items-center justify-center">
                              <span className="text-gray-300 text-xs">+</span>
                            </div>
                          )}
                        </button>
                      </td>
                    );
                  })}

                  {/* SOLL/IST summary columns */}
                  {compact ? null : (
                    <SollIstCell staffId={staff.id} sollIstEntry={sollIstMap.get(staff.id)} />
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function getTrafficLightColor(deltaHours: number): string {
  // Grün: IST ≥ SOLL - 2h
  // Gelb: IST < SOLL - 2h und > SOLL - 8h
  // Rot: IST < SOLL - 8h
  if (deltaHours >= -2) {
    return "text-green-600";
  }
  if (deltaHours > -8) {
    return "text-yellow-600";
  }
  return "text-red-600";
}

function getTrafficLightIcon(deltaHours: number): string {
  if (deltaHours >= -2) {
    return "🟢";
  }
  if (deltaHours > -8) {
    return "🟡";
  }
  return "🔴";
}

interface SollIstCellProps {
  staffId: string;
  sollIstEntry?: SollIstEntry;
}

function SollIstCell({ staffId, sollIstEntry }: SollIstCellProps) {
  if (!sollIstEntry) {
    return (
      <>
        <td className="border-r border-b border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-3 text-center text-sm text-gray-600 dark:text-gray-400 bg-brand-mist">
          –
        </td>
        <td className="border-r border-b border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-3 text-center text-sm text-gray-600 dark:text-gray-400 bg-green-50 dark:bg-green-950/30">
          –
        </td>
        <td className="border-r border-b border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-3 text-center text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-[var(--surface-overlay)]">
          –
        </td>
      </>
    );
  }

  const { sollHours, istHours, deltaHours } = sollIstEntry;
  const deltaColor = getTrafficLightColor(deltaHours);
  const trafficLight = getTrafficLightIcon(deltaHours);

  return (
    <>
      <td className="border-r border-b border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-3 text-center text-sm font-medium text-gray-700 dark:text-gray-300 bg-brand-mist">
        {sollHours.toFixed(1)}
      </td>
      <td className="border-r border-b border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-3 text-center text-sm font-medium text-gray-700 dark:text-gray-300 bg-green-50 dark:bg-green-950/30">
        {istHours.toFixed(1)}
      </td>
      <td
        className={`border-r border-b border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-3 text-center text-sm font-bold bg-gray-50 dark:bg-[var(--surface-overlay)] ${deltaColor}`}
      >
        {deltaHours > 0 ? "+" : ""}
        {deltaHours.toFixed(1)} {trafficLight}
      </td>
    </>
  );
}

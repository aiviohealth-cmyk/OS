"use client";

import React, { useState } from "react";
import { Badge } from "../atoms/Badge";
import { SollIstAmpel } from "./SollIstAmpel";

export interface ShiftEntry {
  staffId: string;
  staffName: string;
  date: string;
  shiftType: "früh" | "spät" | "nacht" | "urlaub" | "krank" | "frei";
  startTime?: string;
  endTime?: string;
  tourId?: string;
  tourName?: string;
  patientCount?: number;
  duration?: number;
  status?: string;
}

function ShiftTooltip({ entry }: { entry: ShiftEntry }) {
  return (
    <div className="absolute invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 text-white text-xs rounded px-2 py-1 -top-1 left-1/2 -translate-x-1/2 -translate-y-full whitespace-nowrap z-20">
      <div className="font-medium">{entry.shiftType}</div>
      {entry.startTime && entry.endTime && <div>{`${entry.startTime} - ${entry.endTime}`}</div>}
      {entry.duration && <div>{`${entry.duration} Min`}</div>}
      {entry.status && <div>{entry.status}</div>}
      {entry.tourName && <div className="text-orange-300">Tour: {entry.tourName}</div>}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-full">
        <div className="border-4 border-transparent border-t-gray-900" />
      </div>
    </div>
  );
}

export interface DaySummary {
  date: string;
  required: number;
  assigned: number;
  status: "grün" | "gelb" | "rot";
}

export interface StaffSummary {
  staffId: string;
  staffName?: string;
  sollHours: number;
  istHours: number;
  vacationDays: number;
  sickDays: number;
}

export function mapBackendShiftType(
  backendType: string
): "früh" | "spät" | "nacht" | "urlaub" | "krank" | "frei" {
  switch (backendType) {
    case "morning":
      return "früh";
    case "afternoon":
      return "spät";
    case "evening":
      return "nacht";
    case "night":
      return "nacht";
    case "vacation":
      return "urlaub";
    case "sick":
      return "krank";
    default:
      return "frei";
  }
}

export function getAmpelStatus(sollHours: number, istHours: number): "grün" | "gelb" | "rot" {
  if (sollHours === 0) return "grün";
  const diff = istHours - sollHours;
  if (diff >= -2) return "grün";
  if (diff > -8) return "gelb";
  return "rot";
}

interface MitarbeiterTageGridProps {
  year: number;
  month: number;
  entries: ShiftEntry[];
  daySummaries?: DaySummary[];
  staffSummaries?: StaffSummary[];
  onCellClick?: (entry: ShiftEntry) => void;
  onStaffClick?: (staffId: string) => void;
  onDayClick?: (date: string) => void;
  onEmptyCellClick?: (staffId: string, date: string) => void;
  compact?: boolean;
}

const SHIFT_CONFIG = {
  früh: {
    label: "F",
    color: "bg-[#ECFDF5]",
    textColor: "text-[#065F46]",
    bgSoft: "bg-[#ECFDF5]",
  },
  spät: {
    label: "S",
    color: "bg-[#EFF6FF]",
    textColor: "text-[#1E40AF]",
    bgSoft: "bg-[#EFF6FF]",
  },
  nacht: {
    label: "N",
    color: "bg-[var(--surface-raised-dark,#15151C)]",
    textColor: "text-white",
    bgSoft: "bg-[var(--surface-raised-dark,#15151C)]",
  },
  urlaub: {
    label: "U",
    color: "bg-[#FEF3C7]",
    textColor: "text-[#92400E]",
    bgSoft: "bg-[#FEF3C7]",
  },
  krank: {
    label: "K",
    color: "bg-[#FEE2E2]",
    textColor: "text-[#991B1B]",
    bgSoft: "bg-[#FEE2E2]",
  },
  frei: {
    label: "-",
    color: "bg-gray-50",
    textColor: "text-gray-400",
    bgSoft: "bg-gray-50",
  },
};

const STATUS_CONFIG = {
  grün: { color: "bg-[#10B981]", bgSoft: "bg-green-50", label: "grün" },
  gelb: { color: "bg-[#F59E0B]", bgSoft: "bg-yellow-50", label: "gelb" },
  rot: { color: "bg-[#EF4444]", bgSoft: "bg-red-50", label: "rot" },
};

export function MitarbeiterTageGrid({
  year,
  month,
  entries,
  daySummaries,
  staffSummaries,
  onCellClick,
  onStaffClick,
  onDayClick,
  onEmptyCellClick,
  compact = false,
}: MitarbeiterTageGridProps) {
  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const uniqueStaff =
    staffSummaries && staffSummaries.length > 0
      ? staffSummaries.map((s) => ({ staffId: s.staffId, staffName: s.staffName ?? s.staffId }))
      : Array.from(new Map(entries.map((e) => [e.staffId, e])).values()).map((e) => ({
          staffId: e.staffId,
          staffName: e.staffName,
        }));

  const getEntryForDate = (staffId: string, day: number) => {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return entries.find((e) => e.staffId === staffId && e.date === date);
  };

  const getDaySummary = (day: number): DaySummary | undefined => {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return daySummaries?.find((s) => s.date === date);
  };

  const getStaffSummary = (staffId: string): StaffSummary | undefined => {
    return staffSummaries?.find((s) => s.staffId === staffId);
  };

  const handleCellClick = (entry: ShiftEntry) => {
    onCellClick?.(entry);
  };

  const handleStaffClick = (staffId: string, staffName: string) => {
    onStaffClick?.(staffId);
  };

  const handleDayClick = (day: number) => {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    onDayClick?.(date);
  };

  const cellMinWidth = compact ? 28 : 60;
  const cellFontSize = compact ? "text-[10px]" : "text-sm";
  const cellPadding = compact ? "px-1 py-2" : "px-3 py-3";
  const staffMinWidth = compact ? 120 : 150;
  const showTimes = !compact;

  return (
    <div className="bg-white dark:bg-[var(--surface-raised)] rounded-xl shadow border border-gray-100 dark:border-[var(--surface-overlay)] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 dark:bg-[var(--surface-overlay)] text-left">
              <th
                className={
                  "font-semibold text-gray-700 dark:text-gray-300 border-r border-gray-200 dark:border-[var(--surface-overlay)] sticky left-0 bg-gray-50 dark:bg-[var(--surface-overlay)] z-10 px-[var(--row-padding-x,12px)]"
                }
                style={{ minWidth: staffMinWidth }}
              >
                <div className="flex items-center justify-between">
                  <span>Mitarbeiter</span>
                  <button
                    type="button"
                    className="text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                  >
                    +
                  </button>
                </div>
                Mitarbeiter
              </th>
              {days.map((day) => {
                const date = new Date(year, month - 1, day);
                const today = new Date();
                const isToday =
                  today.getFullYear() === year &&
                  today.getMonth() + 1 === month &&
                  today.getDate() === day;
                const dayOfWeek = date.toLocaleDateString("de-DE", { weekday: "short" });
                const summary = getDaySummary(day);
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;

                return (
                  <th
                    key={day}
                    className={`px-2 py-2 text-center border-r border-gray-200 dark:border-[var(--surface-overlay)] cursor-pointer hover:bg-gray-100 dark:hover:bg-[var(--surface-overlay)] ${
                      isWeekend ? "bg-gray-100 dark:bg-[var(--surface-base)]" : ""
                    } ${
                      summary
                        ? `border-b-4 ${summary.status === "grün" ? "border-green-500" : summary.status === "gelb" ? "border-yellow-500" : "border-red-500"}`
                        : ""
                    }`}
                    onClick={() => handleDayClick(day)}
                    onKeyDown={(e) => e.key === "Enter" && handleDayClick(day)}
                    scope="col"
                    style={{ minWidth: cellMinWidth }}
                  >
                    <div className={`text-[8px] mt-0.5 ${compact ? "text-xs" : "text-xs"}`}>
                      {summary?.assigned}/{summary?.required}
                    </div>

                    <div
                      className="bg-white rounded-xl border border-gray-100 overflow-hidden animate-page-in"
                      data-density={compact ? "compact" : "default"}
                    >
                      {day}
                      {isToday && (
                        <span
                          className="w-2 h-2 rounded-full bg-[var(--brand-ink)]"
                          aria-label="Heute"
                        />
                      )}
                    </div>
                    {summary && (
                      <div className={`text-[8px] mt-0.5 ${compact ? "text-xs" : "text-xs"}`}>
                        {summary.assigned}/{summary.required}
                      </div>
                    )}
                  </th>
                );
              })}
              <th className="font-semibold text-gray-700 dark:text-gray-300 border-l-4 border-l-gray-300 dark:border-l-[var(--surface-overlay)] text-right min-w-[80px] px-[var(--row-padding-x,12px)] py-[var(--row-padding-y,8px)]">
                SOLL
              </th>
              <th className="font-semibold text-gray-700 dark:text-gray-300 border-l border-gray-200 dark:border-[var(--surface-overlay)] text-right min-w-[80px] px-[var(--row-padding-x,12px)] py-[var(--row-padding-y,8px)]">
                IST
              </th>
              <th className="font-semibold text-gray-700 dark:text-gray-300 border-l border-gray-200 dark:border-[var(--surface-overlay)] text-right min-w-[80px] px-[var(--row-padding-x,12px)] py-[var(--row-padding-y,8px)]">
                Δ
              </th>
              <th className="font-semibold text-gray-700 dark:text-gray-300 border-l-4 border-l-gray-300 dark:border-l-[var(--surface-overlay)] min-w-[100px] px-[var(--row-padding-x,12px)] py-[var(--row-padding-y,8px)]">
                Urlaub/Kr
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-[var(--surface-overlay)]">
            {uniqueStaff.map((staff) => {
              const summary = getStaffSummary(staff.staffId);
              const isWeekend = (day: number) => {
                const date = new Date(year, month - 1, day);
                return date.getDay() === 0 || date.getDay() === 6;
              };

              return (
                <tr
                  key={staff.staffId}
                  className="hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)]"
                >
                  <td className="border-r border-gray-200 dark:border-[var(--surface-overlay)] sticky left-0 bg-white dark:bg-[var(--surface-raised)] z-10">
                    <button
                      type="button"
                      className="w-full text-left font-medium text-gray-900 dark:text-[var(--text-primary)] hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] px-[var(--row-padding-x,12px)] py-[var(--row-padding-y,8px)] text-[var(--row-font-size,14px)]"
                      onClick={() => handleStaffClick(staff.staffId, staff.staffName)}
                    >
                      {staff.staffName}
                    </button>
                  </td>
                  {days.map((day) => {
                    const entry = getEntryForDate(staff.staffId, day);
                    const shiftType = entry?.shiftType || "frei";
                    const config = SHIFT_CONFIG[shiftType];
                    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

                    const isWeekend =
                      new Date(year, month - 1, day).getDay() === 0 ||
                      new Date(year, month - 1, day).getDay() === 6;

                    return (
                      <td
                        key={day}
                        className={`text-center border-r border-gray-200 dark:border-[var(--surface-overlay)] ${entry ? config.bgSoft : ""} ${isWeekend ? "bg-gray-100 dark:bg-[var(--surface-base)]" : ""}`}
                      >
                        {entry ? (
                          <div
                            className="relative group px-1"
                            style={{
                              paddingTop: "var(--row-padding-y, 8px)",
                              paddingBottom: "var(--row-padding-y, 8px)",
                            }}
                          >
                            <button
                              type="button"
                              className="w-full flex flex-col items-center gap-0.5 hover:opacity-80 transition-opacity"
                              onClick={() => handleCellClick(entry)}
                              aria-label={`${config.label} ${entry.startTime ?? ""}-${entry.endTime ?? ""}`}
                            >
                              <ShiftTooltip entry={entry} />
                              <div className="relative">
                                <span
                                  className={`shift-icon inline-flex items-center justify-center rounded text-white font-bold ${compact ? "w-6 h-6 text-[10px]" : "w-8 h-8 text-xs"} ${config.color}`}
                                >
                                  {config.label}
                                </span>
                                {entry.tourId && (
                                  <span className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-orange-500 border border-white" />
                                )}
                              </div>
                              {showTimes && entry.tourName && (
                                <span className="tour-name-compact-hide text-xs text-gray-600 truncate max-w-[80px]">
                                  {entry.tourName}
                                </span>
                              )}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="block w-full text-center border-2 border-dashed border-gray-300 hover:border-gray-400 hover:bg-[var(--brand-mist)] transition-colors px-1"
                            style={{
                              paddingTop: "var(--row-padding-y, 8px)",
                              paddingBottom: "var(--row-padding-y, 8px)",
                            }}
                            onClick={() => onEmptyCellClick?.(staff.staffId, dateStr)}
                          >
                            <span className="empty-cell-plus text-2xl text-gray-300 group-hover:text-gray-400">
                              +
                            </span>
                          </button>
                        )}
                      </td>
                    );
                  })}
                  <td
                    className="px-4 text-right border-l-4 border-l-gray-300"
                    style={{
                      paddingTop: "var(--row-padding-y, 8px)",
                      paddingBottom: "var(--row-padding-y, 8px)",
                    }}
                  >
                    {summary ? (
                      <SollIstAmpel soll={summary.sollHours} ist={summary.istHours} />
                    ) : (
                      <SollIstAmpel soll={0} ist={0} />
                    )}
                  </td>
                  <td
                    className="px-4 text-right text-gray-600 border-l border-gray-200 font-medium"
                    style={{
                      paddingTop: "var(--row-padding-y, 8px)",
                      paddingBottom: "var(--row-padding-y, 8px)",
                    }}
                  >
                    {summary?.istHours.toFixed(1) || "0.0"}
                  </td>
                  <td
                    className={`px-4 text-right font-bold border-l border-gray-200 ${
                      summary && summary.sollHours - summary.istHours < 0
                        ? "text-red-600"
                        : summary && summary.sollHours - summary.istHours > 0
                          ? "text-green-600"
                          : "text-gray-500"
                    }`}
                    style={{
                      paddingTop: "var(--row-padding-y, 8px)",
                      paddingBottom: "var(--row-padding-y, 8px)",
                    }}
                  >
                    {summary
                      ? `${(summary.sollHours - summary.istHours) > 0 ? "+" : ""}${(summary.sollHours - summary.istHours).toFixed(1)}`
                      : "0.0"}
                  </td>
                  <td
                    className="px-4 text-center border-l-4 border-l-gray-300"
                    style={{
                      paddingTop: "var(--row-padding-y, 8px)",
                      paddingBottom: "var(--row-padding-y, 8px)",
                    }}
                  >
                    {summary && (summary.vacationDays > 0 || summary.sickDays > 0) ? (
                      <div className="flex items-center justify-center gap-2">
                        {summary.vacationDays > 0 && (
                          <Badge variant="default" className="compact-badge">
                            {summary.vacationDays}T Urlaub
                          </Badge>
                        )}
                        {summary.sickDays > 0 && (
                          <Badge variant="error" className="compact-badge">
                            {summary.sickDays}T krank
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default MitarbeiterTageGrid;

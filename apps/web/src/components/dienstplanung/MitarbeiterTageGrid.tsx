"use client";

import React, { useState } from "react";
import { Badge } from "../atoms/Badge";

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
}

const SHIFT_CONFIG = {
  früh: { label: "F", color: "bg-blue-500", textColor: "text-blue-600", bgSoft: "bg-blue-50" },
  spät: {
    label: "S",
    color: "bg-green-500",
    textColor: "text-green-600",
    bgSoft: "bg-green-50",
  },
  nacht: { label: "N", color: "bg-blue-900", textColor: "text-blue-900", bgSoft: "bg-blue-50" },
  urlaub: {
    label: "U",
    color: "bg-orange-500",
    textColor: "text-orange-600",
    bgSoft: "bg-orange-50",
  },
  krank: { label: "K", color: "bg-red-500", textColor: "text-red-600", bgSoft: "bg-red-50" },
  frei: { label: "-", color: "bg-gray-200", textColor: "text-gray-400", bgSoft: "bg-gray-50" },
};

const STATUS_CONFIG = {
  grün: { color: "bg-green-500", bgSoft: "bg-green-50", label: "grün" },
  gelb: { color: "bg-yellow-500", bgSoft: "bg-yellow-50", label: "gelb" },
  rot: { color: "bg-red-500", bgSoft: "bg-red-50", label: "rot" },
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
}: MitarbeiterTageGridProps) {
  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const uniqueStaff = Array.from(new Map(entries.map((e) => [e.staffId, e])).values()).map((e) => ({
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

  return (
    <div className="bg-white rounded-xl shadow border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left">
              <th className="px-4 py-3 font-semibold text-gray-700 border-r border-gray-200 min-w-[150px] sticky left-0 bg-gray-50 z-10">
                Mitarbeiter
              </th>
              {days.map((day) => {
                const date = new Date(year, month - 1, day);
                const dayOfWeek = date.toLocaleDateString("de-DE", { weekday: "short" });
                const summary = getDaySummary(day);

                return (
                  <th
                    key={day}
                    className={`px-3 py-3 text-center border-r border-gray-200 min-w-[60px] cursor-pointer hover:bg-gray-100 ${
                      summary
                        ? `border-b-4 ${summary.status === "grün" ? "border-green-500" : summary.status === "gelb" ? "border-yellow-500" : "border-red-500"}`
                        : ""
                    }`}
                    onClick={() => handleDayClick(day)}
                    onKeyDown={(e) => e.key === "Enter" && handleDayClick(day)}
                    scope="col"
                  >
                    <div className="text-xs text-gray-500 uppercase">{dayOfWeek}</div>
                    <div className="font-medium text-gray-900">{day}</div>
                    {summary && (
                      <div className="text-xs mt-1">
                        {summary.assigned}/{summary.required}
                      </div>
                    )}
                  </th>
                );
              })}
              <th className="px-4 py-3 font-semibold text-gray-700 border-l-4 border-l-gray-300 text-right min-w-[80px]">
                SOLL
              </th>
              <th className="px-4 py-3 font-semibold text-gray-700 border-l border-gray-200 text-right min-w-[80px]">
                IST
              </th>
              <th className="px-4 py-3 font-semibold text-gray-700 border-l border-gray-200 text-right min-w-[80px]">
                Δ
              </th>
              <th className="px-4 py-3 font-semibold text-gray-700 border-l-4 border-l-gray-300 min-w-[100px]">
                Urlaub/Kr
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {uniqueStaff.map((staff, idx) => {
              const staffEntries = entries.filter((e) => e.staffId === staff.staffId);
              const summary = getStaffSummary(staff.staffId);

              return (
                <tr key={staff.staffId} className="hover:bg-gray-50">
                  <td className="border-r border-gray-200 sticky left-0 bg-white z-10">
                    <button
                      type="button"
                      className="w-full px-4 py-3 text-left font-medium text-gray-900 hover:bg-gray-50"
                      onClick={() => handleStaffClick(staff.staffId, staff.staffName)}
                    >
                      {staff.staffName}
                    </button>
                  </td>
                  {days.map((day) => {
                    const entry = getEntryForDate(staff.staffId, day);
                    const shiftType = entry?.shiftType || "frei";
                    const config = SHIFT_CONFIG[shiftType];

                    return (
                      <td
                        key={day}
                        className={`text-center border-r border-gray-200 ${entry ? config.bgSoft : ""}`}
                      >
                        {entry ? (
                          <button
                            type="button"
                            className="w-full px-3 py-3 flex flex-col items-center gap-1 hover:opacity-80 transition-opacity"
                            onClick={() => handleCellClick(entry)}
                            aria-label={`${config.label} ${entry.startTime ?? ""}-${entry.endTime ?? ""}`}
                          >
                            <span
                              className={`inline-flex items-center justify-center w-8 h-8 rounded ${config.color} text-white text-xs font-bold`}
                            >
                              {config.label}
                            </span>
                            {entry.tourName && (
                              <span className="text-xs text-gray-600 truncate max-w-[80px]">
                                {entry.tourName}
                              </span>
                            )}
                            {entry.startTime && entry.endTime && (
                              <span className="text-xs text-gray-500">
                                {entry.startTime}-{entry.endTime}
                              </span>
                            )}
                          </button>
                        ) : (
                          <span className="block px-3 py-3 text-gray-300">-</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-4 py-3 text-right border-l-4 border-l-gray-300">
                    {summary ? (
                      <div className="flex items-center justify-end gap-2">
                        <span className="font-medium text-gray-900">
                          {summary.sollHours.toFixed(1)}
                        </span>
                        <span
                          className={`inline-flex w-3 h-3 rounded-full ${
                            STATUS_CONFIG[getAmpelStatus(summary.sollHours, summary.istHours)].color
                          }`}
                          title={`SOLL: ${summary.sollHours.toFixed(1)}, IST: ${summary.istHours.toFixed(1)}`}
                        />
                      </div>
                    ) : (
                      "0.0"
                    )}
                  </td>
                  <td className="px-4 py-3 text-right text-gray-600 border-l border-gray-200 font-medium">
                    {summary?.istHours.toFixed(1) || "0.0"}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-bold border-l border-gray-200 ${
                      summary && summary.sollHours - summary.istHours < 0
                        ? "text-red-600"
                        : summary && summary.sollHours - summary.istHours > 0
                          ? "text-green-600"
                          : "text-gray-500"
                    }`}
                  >
                    {summary
                      ? `${(summary.sollHours - summary.istHours) > 0 ? "+" : ""}${(summary.sollHours - summary.istHours).toFixed(1)}`
                      : "0.0"}
                  </td>
                  <td className="px-4 py-3 text-center border-l-4 border-l-gray-300">
                    {summary && (summary.vacationDays > 0 || summary.sickDays > 0) ? (
                      <div className="flex items-center justify-center gap-2">
                        {summary.vacationDays > 0 && (
                          <Badge variant="default">{summary.vacationDays}T Urlaub</Badge>
                        )}
                        {summary.sickDays > 0 && (
                          <Badge variant="error">{summary.sickDays}T krank</Badge>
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

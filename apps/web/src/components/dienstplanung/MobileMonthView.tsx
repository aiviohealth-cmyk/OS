"use client";

import React from "react";
import { Badge } from "../atoms/Badge";
import type { ShiftEntry, StaffSummary } from "./MitarbeiterTageGrid";

const SHIFT_CONFIG = {
  früh: {
    label: "F",
    color: "bg-[var(--shift-early)]",
    textColor: "text-[var(--shift-early-text)]",
  },
  spät: {
    label: "S",
    color: "bg-[var(--shift-late)]",
    textColor: "text-[var(--shift-late-text)]",
  },
  nacht: {
    label: "N",
    color: "bg-[var(--shift-night)]",
    textColor: "text-[var(--shift-night-text)]",
  },
  urlaub: {
    label: "U",
    color: "bg-[var(--shift-vacation)]",
    textColor: "text-[var(--shift-vacation-text)]",
  },
  krank: {
    label: "K",
    color: "bg-[var(--color-danger)]",
    textColor: "text-red-600",
  },
  frei: {
    label: "-",
    color: "bg-[var(--shift-other)]",
    textColor: "text-[var(--shift-other-text)]",
  },
};

interface StaffDayShift {
  date: string;
  dayName: string;
  dayNum: number;
  entry?: ShiftEntry;
  isWeekend: boolean;
}

interface StaffSection {
  staffId: string;
  staffName: string;
  days: StaffDayShift[];
  summary?: StaffSummary;
}

interface MobileMonthViewProps {
  year: number;
  month: number;
  entries: ShiftEntry[];
  staffSummaries?: StaffSummary[];
  onCellClick?: (entry: ShiftEntry) => void;
  onEmptyCellClick?: (staffId: string, date: string) => void;
}

export function MobileMonthView({
  year,
  month,
  entries,
  staffSummaries,
  onCellClick,
  onEmptyCellClick,
}: MobileMonthViewProps) {
  const daysInMonth = new Date(year, month, 0).getDate();

  const staffMembers = Array.from(new Map(entries.map((e) => [e.staffId, e])).values()).map(
    (e) => ({
      staffId: e.staffId,
      staffName: e.staffName,
    })
  );

  const getEntryForDate = (staffId: string, day: number) => {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return entries.find((e) => e.staffId === staffId && e.date === date);
  };

  const getDayName = (day: number): string => {
    const date = new Date(year, month - 1, day);
    const dayNames = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
    return dayNames[date.getDay()] ?? "Mo";
  };

  const isWeekend = (day: number) => {
    const date = new Date(year, month - 1, day);
    return date.getDay() === 0 || date.getDay() === 6;
  };

  const staffSections: StaffSection[] = staffMembers.map((staff) => ({
    staffId: staff.staffId,
    staffName: staff.staffName,
    days: Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => ({
      date: `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      dayName: getDayName(day),
      dayNum: day,
      entry: getEntryForDate(staff.staffId, day),
      isWeekend: isWeekend(day),
    })),
    summary: staffSummaries?.find((s) => s.staffId === staff.staffId),
  }));

  return (
    <div className="space-y-4">
      {staffSections.map((section) => (
        <div
          key={section.staffId}
          className="bg-white dark:bg-[var(--surface-raised)] rounded-xl shadow border border-gray-100 dark:border-[var(--surface-overlay)] overflow-hidden"
        >
          {/* Staff Header */}
          <div className="bg-gray-50 dark:bg-[var(--surface-overlay)] px-4 py-3 border-b border-gray-200 dark:border-[var(--surface-overlay)]">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900 dark:text-[var(--text-primary)]">
                {section.staffName}
              </h3>
              {section.summary && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {section.summary.istHours}h / {section.summary.sollHours}h
                </div>
              )}
            </div>
          </div>

          {/* Days Grid */}
          <div className="divide-y divide-gray-100">
            {section.days.map((day) => {
              const config = day.entry ? SHIFT_CONFIG[day.entry.shiftType] : SHIFT_CONFIG.frei;
              const hasAssignment = !!day.entry;

              return (
                <div
                  key={day.dayNum}
                  className={`flex items-center justify-between p-3 ${
                    day.isWeekend ? "bg-gray-50 dark:bg-[var(--surface-overlay)]" : ""
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="text-center min-w-[40px]">
                      <div className="text-xs text-gray-500 dark:text-gray-400">{day.dayName}</div>
                      <div className="text-lg font-semibold text-gray-900 dark:text-[var(--text-primary)]">
                        {day.dayNum}
                      </div>
                    </div>
                    {hasAssignment && day.entry ? (
                      <button
                        type="button"
                        onClick={() => onCellClick?.(day.entry!)}
                        className="flex items-center gap-2 flex-1 min-w-0"
                      >
                        <span
                          className={`inline-flex items-center justify-center w-8 h-8 rounded text-white font-bold text-sm ${config.color}`}
                        >
                          {config.label}
                        </span>
                        <div className="flex-1 min-w-0 text-left">
                          {day.entry.tourName && (
                            <div className="text-sm text-gray-600 truncate">
                              {day.entry.tourName}
                            </div>
                          )}
                          {day.entry.startTime && day.entry.endTime && (
                            <div className="text-xs text-gray-500">
                              {day.entry.startTime} - {day.entry.endTime}
                            </div>
                          )}
                        </div>
                        {day.entry.tourId && (
                          <span className="w-2 h-2 rounded-full bg-orange-500 flex-shrink-0" />
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onEmptyCellClick?.(section.staffId, day.date)}
                        className="flex items-center gap-2 flex-1 min-w-0 border-2 border-dashed border-gray-300 rounded-lg p-2 hover:border-gray-400 hover:bg-[var(--brand-mist)] transition-colors"
                      >
                        <span className="text-xl text-gray-300">+</span>
                        <span className="text-sm text-gray-500">Schicht hinzufügen</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary Footer */}
          {section.summary && (
            <div className="bg-gray-50 dark:bg-[var(--surface-overlay)] px-4 py-3 border-t border-gray-200 dark:border-[var(--surface-overlay)]">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">
                  SOLL: {section.summary.sollHours}h
                </span>
                <span className="text-gray-600 dark:text-gray-400">
                  IST: {section.summary.istHours}h
                </span>
                <span
                  className={`font-medium ${
                    section.summary.sollHours - section.summary.istHours > 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {section.summary.sollHours - section.summary.istHours > 0 ? "+" : ""}
                  {(section.summary.sollHours - section.summary.istHours).toFixed(1)}h
                </span>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default MobileMonthView;

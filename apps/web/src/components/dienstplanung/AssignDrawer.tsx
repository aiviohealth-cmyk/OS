"use client";

import React, { useState } from "react";

interface AvailableStaff {
  staffId: string;
  staffName: string;
  qualification?: string;
  hoursToday?: number;
  hasConflict?: boolean;
  conflictType?: string;
}

interface AssignDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  staffId: string;
  date: string;
  availableStaff?: AvailableStaff[];
  onAssign: (staffId: string, date: string, shiftType: string) => void;
}

const SHIFT_TYPES = [
  { value: "morning", label: "Frühdienst", time: "06:00 – 14:00" },
  { value: "afternoon", label: "Spätdienst", time: "14:00 – 22:00" },
  { value: "evening", label: "Nachtdienst", time: "22:00 – 06:00" },
];

export function AssignDrawer({
  isOpen,
  onClose,
  staffId,
  date,
  availableStaff = [],
  onAssign,
}: AssignDrawerProps) {
  const [selectedShiftType, setSelectedShiftType] = useState("morning");

  if (!isOpen) return null;

  const formattedDate = date
    ? new Date(date).toLocaleDateString("de-DE", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "";

  const staffMember = availableStaff.find((s) => s.staffId === staffId);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-40"
        onClick={onClose}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        role="button"
        tabIndex={-1}
        aria-label="Schließen"
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Schicht zuweisen</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {staffMember?.staffName ?? "Mitarbeiter"} · {formattedDate}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500"
            aria-label="Schließen"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
          {/* Shift type selection */}
          <div>
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Schichttyp</h3>
            <div className="space-y-2">
              {SHIFT_TYPES.map((shift) => (
                <label
                  key={shift.value}
                  className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                    selectedShiftType === shift.value
                      ? "border-primary-500 bg-primary-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="shiftType"
                    value={shift.value}
                    checked={selectedShiftType === shift.value}
                    onChange={() => setSelectedShiftType(shift.value)}
                    className="sr-only"
                  />
                  <div className="flex-1">
                    <div className="font-medium text-gray-900">{shift.label}</div>
                    <div className="text-sm text-gray-500">{shift.time}</div>
                  </div>
                  {selectedShiftType === shift.value && (
                    <span className="text-primary-600 font-bold">✓</span>
                  )}
                </label>
              ))}
            </div>
          </div>

          {/* Conflict warning */}
          {staffMember?.hasConflict && (
            <div className="rounded-lg p-3 bg-amber-50 border border-amber-200 text-amber-800 text-sm">
              ⚠️ {staffMember.conflictType ?? "Konflikt erkannt"} — bitte prüfen.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={() => onAssign(staffId, date, selectedShiftType)}
            className="flex-1 px-4 py-2.5 rounded-lg bg-primary-600 text-white font-medium hover:bg-primary-700"
          >
            Zuweisen
          </button>
        </div>
      </div>
    </>
  );
}

export default AssignDrawer;

"use client";

import { Modal } from "@/components/molecules/Modal";
import type { Shift } from "@/lib/api/dienstplanung";
import React from "react";

interface SchichtModalProps {
  isOpen: boolean;
  onClose: () => void;
  shift?: Shift & {
    tourName?: string;
    patientCount?: number;
    staffName?: string;
  };
  onKrankmelden: () => void;
}

export function SchichtModal({ isOpen, onClose, shift, onKrankmelden }: SchichtModalProps) {
  if (!shift) return null;

  const SHIFT_LABELS: Record<string, string> = {
    morning: "Früh",
    afternoon: "Spät",
    evening: "Abend",
    night: "Nacht",
    on_call: "RD",
    custom: "Sonder",
  };

  const getShiftColor = (shiftType: string) => {
    switch (shiftType) {
      case "morning":
        return "var(--shift-early)";
      case "afternoon":
        return "var(--shift-late)";
      case "night":
        return "var(--shift-night)";
      default:
        return "var(--shift-early)";
    }
  };

  const shiftColor = shift ? getShiftColor(shift.shiftType) : "var(--shift-early)";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Schicht: ${shift.staffName}`}>
      <div className="space-y-4">
        {/* Shift Details */}
        <div
          className="p-4 bg-gray-50 rounded-lg space-y-2 border-l-4"
          style={{ borderLeftColor: shiftColor }}
        >
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Datum:</span>
            <span className="text-sm font-medium">
              {new Date(shift.shiftDate).toLocaleDateString("de-DE", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-600">Schichttyp:</span>
            <span className="text-sm font-medium">
              {SHIFT_LABELS[shift.shiftType] || shift.shiftType}
            </span>
          </div>
          {shift.startTime && shift.endTime && (
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Zeit:</span>
              <span className="text-sm font-medium">
                {shift.startTime}–{shift.endTime}
              </span>
            </div>
          )}
          {shift.tourName && (
            <div className="flex justify-between">
              <span className="text-sm text-gray-600">Tour:</span>
              <span className="text-sm font-medium">
                {shift.tourName} ({shift.patientCount} Patienten)
              </span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 pt-4 border-t">
          <button
            type="button"
            onClick={onKrankmelden}
            className="w-full px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Krankmelden
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-full px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Schließen
          </button>
        </div>
      </div>
    </Modal>
  );
}

"use client";

import { Modal } from "@/components/molecules/Modal";
import { type Shift, dienstplanungApi } from "@/lib/api/dienstplanung";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";

export interface SubstitutionCandidate {
  staffId: string;
  staffName: string;
  available: boolean;
  conflict?: string;
}

interface KrankmeldungModalProps {
  isOpen: boolean;
  onClose: () => void;
  shift?: Shift & {
    tourName?: string;
    patientCount?: number;
    staffName?: string;
  };
}

export function KrankmeldungModal({ isOpen, onClose, shift }: KrankmeldungModalProps) {
  const queryClient = useQueryClient();
  const [selectedSubstitute, setSelectedSubstitute] = useState<string>("");

  const { data: candidates = [], isLoading: isLoadingCandidates } = useQuery({
    queryKey: ["substitution-candidates", shift?.id],
    queryFn: () => dienstplanungApi.getSubstitutionCandidates(shift?.id || ""),
    enabled: isOpen && !!shift,
  });

  const sickReportMutation = useMutation({
    mutationFn: () => dienstplanungApi.reportSick(shift?.id || "", selectedSubstitute || undefined),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["shifts"] });
      queryClient.invalidateQueries({ queryKey: ["day-summaries"] });
      queryClient.invalidateQueries({ queryKey: ["soll-ist"] });
      onClose();
    },
  });

  if (!shift) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Krankmeldung: ${shift.staffName} — ${new Date(shift.shiftDate).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}`}
    >
      <div className="space-y-4">
        {/* Shift Info */}
        <div className="p-3 bg-gray-50 rounded-lg">
          <div className="text-sm text-gray-600">Schicht: {shift.shiftType}</div>
          {shift.startTime && shift.endTime && (
            <div className="text-sm text-gray-600">
              {shift.startTime}–{shift.endTime}
            </div>
          )}
          {shift.tourName && (
            <div className="text-sm text-gray-600 mt-1">
              Tour: {shift.tourName} · {shift.patientCount} Patienten
            </div>
          )}
        </div>

        {/* Substitution Candidates */}
        <div>
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Vertretungsvorschläge:</h3>
          {isLoadingCandidates ? (
            <div className="text-sm text-gray-400">Lade Vorschläge...</div>
          ) : candidates.length === 0 ? (
            <div className="text-sm text-gray-400">Keine Vertretungsvorschläge verfügbar</div>
          ) : (
            <div className="space-y-2">
              {candidates.map((candidate) => (
                <label
                  key={candidate.staffId}
                  className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-colors ${
                    selectedSubstitute === candidate.staffId
                      ? "bg-[var(--brand-mist)] border border-[var(--brand-mist)]"
                      : "hover:bg-gray-50 border border-transparent"
                  }`}
                >
                  <input
                    type="radio"
                    name="substitute"
                    value={candidate.staffId}
                    checked={selectedSubstitute === candidate.staffId}
                    onChange={() => setSelectedSubstitute(candidate.staffId)}
                    className="w-4 h-4 text-[var(--brand-ink)]"
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">{candidate.staffName}</div>
                    <div className="text-xs text-gray-500">
                      {candidate.available
                        ? "Verfügbar"
                        : `Konflikt: ${candidate.conflict || "nicht verfügbar"}`}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={() => sickReportMutation.mutate()}
            disabled={sickReportMutation.isPending}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50"
          >
            {sickReportMutation.isPending
              ? "Wird gespeichert..."
              : "Krankmelden + Vertretung zuweisen"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

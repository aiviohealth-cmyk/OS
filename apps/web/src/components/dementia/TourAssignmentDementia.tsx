"use client";

import { useState, useEffect } from "react";
import { MoodStatusPicker } from "@/components/dementia/MoodStatusPicker";
import { DementiaNoteInput } from "@/components/dementia/DementiaNoteInput";
import { CareContinuityBadge } from "@/components/dementia/CareContinuityBadge";
import { useToast } from "@/components/ui/Toaster";
import { updateCareContinuity } from "@/lib/api/dementia";

interface TourAssignmentDementiaProps {
  tourAssignmentId: string;
  clientId: string;
  primaryCaregiverId?: string;
  onDocumentationStart?: () => void;
}

export function TourAssignmentDementia({
  tourAssignmentId,
  clientId,
  primaryCaregiverId,
  onDocumentationStart,
}: TourAssignmentDementiaProps) {
  const [moodStatusCode, setMoodStatusCode] = useState<string | undefined>();
  const [dementiaNote, setDementiaNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanged, setHasChanged] = useState(false);
  const toast = useToast();

  const handleSave = async () => {
    if (!moodStatusCode && !dementiaNote) return;

    setIsSaving(true);
    try {
      if (moodStatusCode || dementiaNote) {
        await fetch(`/api/v1/tour-assignments/${tourAssignmentId}/care-continuity`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            moodStatus: moodStatusCode,
            dementiaNote: dementiaNote,
          }),
        });
        toast.success("Dokumentation gespeichert");
      }
    } catch (error) {
      console.error("Error saving dementia data:", error);
      toast.error("Beim Speichern ist ein Fehler aufgetreten.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleMoodChange = (code: string) => {
    setMoodStatusCode(code);
    setHasChanged(true);
  };

  const handleNoteChange = (note: string) => {
    setDementiaNote(note);
    setHasChanged(true);
  };

  return (
    <div className="space-y-4">
      {/* Care Continuity Badge */}
      <div>
        <CareContinuityBadge primaryCaregiverId={primaryCaregiverId} showDetails={false} />
      </div>

      {/* Mood Status Picker */}
      <div className="space-y-2">
        <span className="text-sm font-semibold text-gray-700 block">
          Aktueller Stimmungszustand
        </span>
        <MoodStatusPicker value={moodStatusCode} onChange={handleMoodChange} compact={false} />
      </div>

      {/* Dementia Note Input */}
      <div>
        <DementiaNoteInput
          value={dementiaNote}
          onChange={handleNoteChange}
          onSave={handleSave}
          placeholder="Besondere Vorkommnisse während der Tour..."
        />
      </div>

      {/* Save Button */}
      <div className="flex gap-2">
        {onDocumentationStart && (
          <button
            type="button"
            onClick={onDocumentationStart}
            className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 text-sm font-semibold rounded-lg hover:bg-gray-200 transition-colors"
          >
            Abbrechen
          </button>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={isSaving || !hasChanged}
          className="flex-1 px-4 py-2 bg-[var(--brand-ink)] text-white text-sm font-semibold rounded-lg hover:bg-[var(--brand-slate)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSaving ? "Speichern..." : "Speichern"}
        </button>
      </div>
    </div>
  );
}

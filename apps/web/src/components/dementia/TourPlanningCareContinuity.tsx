"use client";

import { useState, useEffect } from "react";
import { CareContinuityAlert } from "./CareContinuityBadge";

interface TourPlanningCareContinuityProps {
  tourAssignmentId: string;
  previousCaregiverId?: string;
  newCaregiverId?: string;
  onChange?: (data: { previousCaregiverId?: string; newCaregiverId?: string }) => void;
}

export function TourPlanningCareContinuity({
  tourAssignmentId,
  previousCaregiverId,
  newCaregiverId,
  onChange,
}: TourPlanningCareContinuityProps) {
  const [hasChanged, setHasChanged] = useState(false);

  useEffect(() => {
    // Check if caregiver has changed
    if (previousCaregiverId && newCaregiverId && previousCaregiverId !== newCaregiverId) {
      setHasChanged(true);
    } else {
      setHasChanged(false);
    }
  }, [previousCaregiverId, newCaregiverId]);

  const handleAcknowledge = () => {
    setHasChanged(false);
    if (onChange) {
      onChange({ previousCaregiverId, newCaregiverId });
    }
  };

  if (!hasChanged) {
    return null;
  }

  return (
    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg space-y-3">
      <CareContinuityAlert
        hasChanged={hasChanged}
        previousCaregiverId={previousCaregiverId}
        newCaregiverId={newCaregiverId}
      />

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="continuity-acknowledged"
          className="w-4 h-4 rounded border-gray-300 text-[var(--brand-ink)] focus:ring-[var(--color-info)]"
          onChange={(e) => {
            if (e.target.checked) {
              handleAcknowledge();
            }
          }}
        />
        <label htmlFor="continuity-acknowledged" className="text-sm text-yellow-800">
          Ich bestätige, dass die Kontinuität der Betreuung sichergestellt ist
        </label>
      </div>
    </div>
  );
}

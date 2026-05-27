"use client";

import { useEffect, useState } from "react";

interface ReassessmentBadgeProps {
  patientId: string;
}

interface CareTransitionWithReminder {
  id: string;
  client_id: string;
  transition_date: string;
  reassessment_needed: boolean;
  reassessment_completed: boolean;
  status: string;
}

export function ReassessmentBadge({ patientId }: ReassessmentBadgeProps) {
  const [needsReassessment, setNeedsReassessment] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkReassessment = async () => {
      try {
        const response = await fetch(
          `/api/v1/clients/${patientId}/care-transitions?include=reminders`
        );
        if (response.ok) {
          const data: CareTransitionWithReminder[] = await response.json();
          const hasPending = data.some(
            (t) =>
              t.reassessment_needed && !t.reassessment_completed && t.status !== "abgeschlossen"
          );
          setNeedsReassessment(hasPending);
        }
      } catch (error) {
        console.error("Failed to check reassessment:", error);
      } finally {
        setLoading(false);
      }
    };

    checkReassessment();
  }, [patientId]);

  if (loading || !needsReassessment) {
    return null;
  }

  return (
    <div className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
      <svg
        className="w-3 h-3"
        fill="currentColor"
        viewBox="0 0 20 20"
        role="img"
        aria-label="48h Reassessment erforderlich"
      >
        <path
          fillRule="evenodd"
          d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
          clipRule="evenodd"
        />
      </svg>
      <span>48h Reassessment erforderlich</span>
    </div>
  );
}

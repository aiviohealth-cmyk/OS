"use client";

import { useEffect, useState } from "react";
import type { CaregiverEducation } from "@/lib/api/skin-assessments";
import { useToast } from "@/components/ui/Toaster";

interface PflegeschulungListProps {
  patientId: string;
  onAdd?: () => void;
}

export function PflegeschulungList({ patientId, onAdd }: PflegeschulungListProps) {
  const toast = useToast();
  const [educations, setEducations] = useState<CaregiverEducation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // biome-ignore lint/correctness/useExhaustiveDependencies: loadEducations captures patientId; re-run when patientId changes
  useEffect(() => {
    loadEducations();
  }, [patientId]);

  const loadEducations = async () => {
    setIsLoading(true);
    try {
      const { getCaregiverEducations } = await import("@/lib/api/skin-assessments");
      const data = await getCaregiverEducations(patientId);
      setEducations(data.educations || []);
    } catch (error) {
      console.error("Error loading caregiver educations:", error);
      toast.error("Fehler beim Laden der Schulungen");
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (educations.length === 0) {
    return (
      <div className="text-center p-8 bg-gray-50 rounded-lg">
        <p className="text-gray-500 mb-4">Keine Pflegeschulungen dokumentiert</p>
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            + Schulung dokumentieren
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Dokumentierte Schulungen</h3>
        {onAdd && (
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            + Neue Schulung
          </button>
        )}
      </div>

      <div className="divide-y divide-gray-200 border border-gray-200 rounded-lg">
        {educations.map((education) => (
          <div key={education.id} className="p-4 hover:bg-gray-50">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">{education.topic}</p>
                <p className="text-sm text-gray-600 mt-1">{education.attendee}</p>
                <p className="text-xs text-gray-500 mt-1">{formatDate(education.educationDate)}</p>
              </div>
              {education.comprehensionConfirmed && (
                <div className="flex-shrink-0 ml-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Verständnis bestätigt
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

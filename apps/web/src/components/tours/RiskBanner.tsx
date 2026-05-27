"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/client";

interface Assessment {
  id: string;
  type: string;
  status: "ok" | "due_soon" | "overdue";
  lastAssessmentDate?: string | null;
  nextDueDate?: string | null;
  score?: number | null;
}

interface ClientRiskProfile {
  id: string;
  clientId: string;
  patientId: string;
  clientName: string;
  assessments: Assessment[];
  hasOverdue: boolean;
  hasDueSoon: boolean;
}

interface RiskBannerProps {
  patientId: string;
}

const ASSESSMENT_LABELS: Record<string, string> = {
  barthel: "Barthel-Index",
  braden: "Braden",
  nrs: "NRS (Schmerz)",
  "fall-risk": "Sturzrisiko",
  bmi: "BMI",
  "mini-cog": "Mini-Cog",
};

export function RiskBanner({ patientId }: RiskBannerProps) {
  const [riskData, setRiskData] = useState<ClientRiskProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    async function fetchRiskData() {
      try {
        const response = await apiClient.get<ClientRiskProfile>(
          `/api/v1/clients/${patientId}/assessments`
        );
        setRiskData(response);
      } catch (error) {
        console.log("Risk data not available or endpoint not ready");
        setRiskData(null);
      } finally {
        setLoading(false);
      }
    }

    if (patientId) {
      fetchRiskData();
    }
  }, [patientId]);

  if (loading) {
    return null;
  }

  if (!riskData || (!riskData.hasOverdue && !riskData.hasDueSoon)) {
    return null;
  }

  const overdueCount = riskData.assessments.filter((a) => a.status === "overdue").length;
  const dueSoonCount = riskData.assessments.filter((a) => a.status === "due_soon").length;

  return (
    <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg p-3 mb-4">
      <div className="flex items-start gap-3">
        <span className="text-amber-500 text-lg shrink-0" aria-hidden="true">
          ⚠
        </span>
        <div className="flex-1">
          <p className="font-semibold text-amber-800 dark:text-amber-200 text-sm">
            Assessments fällig
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
            {overdueCount > 0 && (
              <span className="font-medium">
                {overdueCount} {overdueCount === 1 ? "überfällig" : "überfällige"}
              </span>
            )}
            {overdueCount > 0 && dueSoonCount > 0 && <span>, </span>}
            {dueSoonCount > 0 && (
              <span className="font-medium">
                {dueSoonCount} {dueSoonCount === 1 ? "bald fällig" : "bald fällige"}
              </span>
            )}
          </p>

          {showDetails && (
            <div className="mt-2 text-xs text-amber-800 dark:text-amber-300">
              {riskData.assessments
                .filter((a) => a.status === "overdue" || a.status === "due_soon")
                .map((assessment) => (
                  <div key={assessment.id} className="flex justify-between py-0.5">
                    <span>{ASSESSMENT_LABELS[assessment.type] || assessment.type}</span>
                    <span className="font-medium">
                      {assessment.status === "overdue" ? "überfällig" : "bald fällig"}
                    </span>
                  </div>
                ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="text-xs font-medium text-amber-700 dark:text-amber-300 hover:underline mt-1"
          >
            {showDetails ? "Weniger anzeigen" : "Mehr anzeigen"}
          </button>

          <button
            type="button"
            onClick={() => {
              // Navigate to risk cockpit or assessment form
              window.location.href = `/dashboard/risiko-cockpit?patientId=${patientId}`;
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 dark:text-amber-200 hover:underline mt-2"
          >
            Zum Risiko-Cockpit →
          </button>
        </div>
      </div>
    </div>
  );
}

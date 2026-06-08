"use client";

import type { Assessment, ClientRiskProfile } from "@/lib/types/risk-cockpit";

const ASSESSMENT_LABELS: Record<Assessment["type"], string> = {
  barthel: "Barthel-Index",
  braden: "Braden",
  nrs: "NRS",
  "fall-risk": "Sturzrisiko",
  bmi: "BMI",
  "mini-cog": "Mini-Cog",
};

type HeatmapStatus = "current" | "soon_30_60" | "upcoming_60_90" | "late_90_120" | "critical";

const ASSESSMENT_COLORS: Record<HeatmapStatus, string> = {
  current: "bg-blue-500",
  soon_30_60: "bg-blue-100",
  upcoming_60_90: "bg-white",
  late_90_120: "bg-orange-200",
  critical: "bg-orange-500",
};

function getDaysUntilDue(assessment: Assessment): number {
  if (!assessment.nextDueDate) return 999;
  const now = new Date();
  const dueDate = new Date(assessment.nextDueDate);
  const diffTime = dueDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

function getStatusFromDays(days: number): HeatmapStatus {
  if (days < 30) return "current";
  if (days < 60) return "soon_30_60";
  if (days < 90) return "upcoming_60_90";
  if (days < 120) return "late_90_120";
  return "critical";
}

interface HeatmapProps {
  clients: ClientRiskProfile[];
  onCellClick?: (clientId: string, assessmentType: Assessment["type"]) => void;
}

export function Heatmap({ clients, onCellClick }: HeatmapProps) {
  const assessmentTypes: Assessment["type"][] = [
    "barthel",
    "braden",
    "nrs",
    "fall-risk",
    "bmi",
    "mini-cog",
  ];

  const getStatus = (client: ClientRiskProfile, type: Assessment["type"]): HeatmapStatus => {
    const assessment = client.assessments.find((a) => a.type === type);
    if (!assessment) return "current";

    const days = getDaysUntilDue(assessment);
    return getStatusFromDays(days);
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse min-w-[800px]">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 p-3 text-left text-sm font-semibold text-gray-700 dark:text-gray-300">
              Klient
            </th>
            {assessmentTypes.map((type) => (
              <th
                key={type}
                className="border border-gray-200 dark:border-gray-700 p-3 text-center text-sm font-semibold text-gray-700 dark:text-gray-300 min-w-[100px]"
              >
                {ASSESSMENT_LABELS[type]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {clients.map((client) => (
            <tr key={client.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
              <td className="sticky left-0 z-10 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 p-3">
                <div className="font-medium text-gray-900 dark:text-gray-100">
                  {client.clientName}
                </div>
                <div className="text-xs text-gray-500">
                  {client.hasOverdue && (
                    <span className="text-orange-600 font-medium">überfällig</span>
                  )}
                  {client.hasDueSoon && !client.hasOverdue && (
                    <span className="text-gray-600">bald fällig</span>
                  )}
                  {!client.hasOverdue && !client.hasDueSoon && (
                    <span className="text-blue-600">aktuell</span>
                  )}
                </div>
              </td>
              {assessmentTypes.map((type) => {
                const status = getStatus(client, type);
                return (
                  <td
                    key={type}
                    className={`border border-white dark:border-gray-700 p-2 text-center cursor-pointer hover:opacity-80 transition-opacity ${
                      ASSESSMENT_COLORS[status]
                    }`}
                    onClick={() => onCellClick?.(client.clientId, type)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        onCellClick?.(client.clientId, type);
                      }
                    }}
                  >
                    <span
                      className={`text-xs font-medium ${
                        status === "current" || status === "critical"
                          ? "text-white"
                          : "text-gray-700"
                      }`}
                    >
                      {status === "current" ? "✓" : status === "critical" ? "✕" : "!"}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

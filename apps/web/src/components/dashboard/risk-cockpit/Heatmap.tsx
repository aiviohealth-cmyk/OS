"use client";

import type { Assessment, AssessmentStatus, ClientRiskProfile } from "@/lib/types/risk-cockpit";

const ASSESSMENT_LABELS: Record<Assessment["type"], string> = {
  barthel: "Barthel-Index",
  braden: "Braden",
  nrs: "NRS",
  "fall-risk": "Sturzrisiko",
  bmi: "BMI",
  "mini-cog": "Mini-Cog",
};

const ASSESSMENT_COLORS: Record<AssessmentStatus, string> = {
  ok: "bg-green-500",
  due_soon: "bg-yellow-500",
  overdue: "bg-red-500",
};

const ASSESSMENT_LABEL_COLORS: Record<AssessmentStatus, string> = {
  ok: "text-green-700 dark:text-green-300",
  due_soon: "text-yellow-700 dark:text-yellow-300",
  overdue: "text-red-700 dark:text-red-300",
};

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

  const getStatus = (client: ClientRiskProfile, type: Assessment["type"]): AssessmentStatus => {
    const assessment = client.assessments.find((a) => a.type === type);
    return assessment?.status || "ok";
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
                    <span className="text-red-600 font-medium">überfällig</span>
                  )}
                  {client.hasDueSoon && !client.hasOverdue && (
                    <span className="text-yellow-600">bald fällig</span>
                  )}
                  {!client.hasOverdue && !client.hasDueSoon && (
                    <span className="text-green-600">aktuell</span>
                  )}
                </div>
              </td>
              {assessmentTypes.map((type) => {
                const status = getStatus(client, type);
                return (
                  <td
                    key={type}
                    className={`border border-gray-200 dark:border-gray-700 p-2 text-center cursor-pointer hover:opacity-80 transition-opacity ${
                      ASSESSMENT_COLORS[status]
                    }`}
                    onClick={() => onCellClick?.(client.clientId, type)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        onCellClick?.(client.clientId, type);
                      }
                    }}
                  >
                    <span className="text-xs font-medium text-white">
                      {status === "ok" ? "✓" : status === "due_soon" ? "!" : "✕"}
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

export function getStatusColor(status: AssessmentStatus): string {
  return ASSESSMENT_LABEL_COLORS[status];
}

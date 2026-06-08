"use client";

import { Suspense, useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Heatmap } from "@/components/dashboard/risk-cockpit/Heatmap";
import { FilterBar } from "@/components/dashboard/risk-cockpit/FilterBar";
import { apiClient } from "@/lib/api/client";
import type { RiskCockpitData, ClientRiskProfile, Assessment } from "@/lib/types/risk-cockpit";

// Mock data for development (until backend API is ready)
const MOCK_DATA: RiskCockpitData = {
  clients: [
    {
      id: "1",
      clientId: "c1",
      patientId: "p1",
      clientName: "Müller, Helga",
      assessments: [
        {
          id: "a1",
          clientId: "c1",
          patientId: "p1",
          type: "barthel",
          status: "ok",
          lastAssessmentDate: "2026-05-20",
          nextDueDate: "2026-06-20",
        },
        {
          id: "a2",
          clientId: "c1",
          patientId: "p1",
          type: "braden",
          status: "due_soon",
          lastAssessmentDate: "2026-04-15",
          nextDueDate: "2026-05-28",
        },
        {
          id: "a3",
          clientId: "c1",
          patientId: "p1",
          type: "nrs",
          status: "ok",
          lastAssessmentDate: "2026-05-10",
          nextDueDate: "2026-06-10",
        },
        {
          id: "a4",
          clientId: "c1",
          patientId: "p1",
          type: "fall-risk",
          status: "overdue",
          lastAssessmentDate: "2026-03-01",
          nextDueDate: "2026-05-01",
        },
        {
          id: "a5",
          clientId: "c1",
          patientId: "p1",
          type: "bmi",
          status: "ok",
          lastAssessmentDate: "2026-05-15",
          nextDueDate: "2026-06-15",
        },
        {
          id: "a6",
          clientId: "c1",
          patientId: "p1",
          type: "mini-cog",
          status: "ok",
          lastAssessmentDate: "2026-05-01",
          nextDueDate: "2026-06-01",
        },
      ],
      hasOverdue: true,
      hasDueSoon: true,
    },
    {
      id: "2",
      clientId: "c2",
      patientId: "p2",
      clientName: "Schmidt, Otto",
      assessments: [
        { id: "a7", clientId: "c2", patientId: "p2", type: "barthel", status: "ok" },
        { id: "a8", clientId: "c2", patientId: "p2", type: "braden", status: "ok" },
        { id: "a9", clientId: "c2", patientId: "p2", type: "nrs", status: "ok" },
        { id: "a10", clientId: "c2", patientId: "p2", type: "fall-risk", status: "ok" },
        { id: "a11", clientId: "c2", patientId: "p2", type: "bmi", status: "ok" },
        { id: "a12", clientId: "c2", patientId: "p2", type: "mini-cog", status: "ok" },
      ],
      hasOverdue: false,
      hasDueSoon: false,
    },
    {
      id: "3",
      clientId: "c3",
      patientId: "p3",
      clientName: "Weber, Emma",
      assessments: [
        {
          id: "a13",
          clientId: "c3",
          patientId: "p3",
          type: "barthel",
          status: "due_soon",
          lastAssessmentDate: "2026-04-20",
          nextDueDate: "2026-05-30",
        },
        { id: "a14", clientId: "c3", patientId: "p3", type: "braden", status: "ok" },
        { id: "a15", clientId: "c3", patientId: "p3", type: "nrs", status: "ok" },
        { id: "a16", clientId: "c3", patientId: "p3", type: "fall-risk", status: "ok" },
        { id: "a17", clientId: "c3", patientId: "p3", type: "bmi", status: "ok" },
        { id: "a18", clientId: "c3", patientId: "p3", type: "mini-cog", status: "ok" },
      ],
      hasOverdue: false,
      hasDueSoon: true,
    },
  ],
  summary: {
    total: 3,
    withOverdue: 1,
    withDueSoon: 2,
    ok: 1,
  },
};

function RiskCockpitContent() {
  const [data, setData] = useState<RiskCockpitData | null>(null);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();

  const tourToday = searchParams.get("tourToday") === "true";
  const overdue = searchParams.get("overdue") === "true";
  const dueSoon = searchParams.get("dueSoon") === "true";

  useEffect(() => {
    async function fetchData() {
      try {
        // Try to fetch from API, fall back to mock data
        const response = await apiClient.get<RiskCockpitData>("/api/v1/dashboard/risk-cockpit");
        setData(response);
      } catch (error) {
        console.log("Using mock data for risk cockpit");
        setData(MOCK_DATA);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const filteredClients = useMemo(() => {
    if (!data) return [];

    let clients = data.clients;

    if (tourToday) {
      // Filter by clients with tour today
      clients = clients.filter((c) => {
        // Mock data doesn't have tour information, so we'll use a heuristic
        // In production, this would check the client's tour schedule
        return c.clientId === "c1" || c.clientId === "c3"; // Clients with tours today (mock)
      });
    }

    if (overdue) {
      clients = clients.filter((c) => c.hasOverdue);
    }

    if (dueSoon) {
      clients = clients.filter((c) => c.hasDueSoon && !c.hasOverdue);
    }

    return clients;
  }, [data, tourToday, overdue, dueSoon]);

  const handleCellClick = (clientId: string, assessmentType: Assessment["type"]) => {
    window.location.href = `/doku/${clientId}/assessments/${assessmentType}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="sticky top-0 z-20 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 py-4">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-50">Risiko-Cockpit</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Assessment-Übersicht für alle Klienten
        </p>
      </div>

      <FilterBar tourToday={tourToday} overdue={overdue} dueSoon={dueSoon} />

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-400">Laden…</p>
        </div>
      ) : (
        <div className="p-4 sm:p-6">
          {data && data.clients.length > 0 ? (
            <>
              <div className="mb-4 flex flex-wrap gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-blue-500" />
                  <span className="text-gray-600 dark:text-gray-400">&lt; 30 Tage</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-blue-100" />
                  <span className="text-gray-600 dark:text-gray-400">30–60 Tage</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-white border border-gray-300" />
                  <span className="text-gray-600 dark:text-gray-400">60–90 Tage</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-orange-100" />
                  <span className="text-gray-600 dark:text-gray-400">90–120 Tage</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-orange-500" />
                  <span className="text-gray-600 dark:text-gray-400">&gt; 120 Tage</span>
                </div>
              </div>
              <Heatmap clients={filteredClients} onCellClick={handleCellClick} />
              <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                {filteredClients.length} von {data.clients.length} Klienten angezeigt
              </p>
            </>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500 dark:text-gray-400">
                {tourToday || overdue || dueSoon
                  ? "Keine Klienten entsprechen den aktuellen Filtern."
                  : "Keine Klienten vorhanden."}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function RiskCockpitPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-64">
          <p className="text-gray-400">Laden…</p>
        </div>
      }
    >
      <RiskCockpitContent />
    </Suspense>
  );
}

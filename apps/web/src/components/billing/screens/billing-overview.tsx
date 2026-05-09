"use client";
// @ts-nocheck
import React, { useState } from "react";
import { billingClient, type BillingClaim } from "@/lib/api/billing";
import { useQuery } from "@tanstack/react-query";

interface BillingOverviewScreenProps {
  year?: number;
  month?: number;
  onSelectClaim?: (claimId: string) => void;
}

export function BillingOverviewScreen({
  year = new Date().getFullYear(),
  month = new Date().getMonth() + 1,
  onSelectClaim,
}: BillingOverviewScreenProps) {
  const [currentYear, setCurrentYear] = useState(year);
  const [currentMonth, setCurrentMonth] = useState(month);

  // Fetch claims for the selected period
  const { data: claims, isLoading } = useQuery({
    queryKey: ["billing-claims", currentYear, currentMonth],
    queryFn: async () => {
      const response = await billingClient.listBillingClaims({
        periodId: `${currentYear}-${String(currentMonth).padStart(2, "0")}`,
      });
      return response.data;
    },
  });

  // Fetch dashboard KPIs
  const { data: dashboard } = useQuery({
    queryKey: ["billing-dashboard", currentYear, currentMonth],
    queryFn: async () => {
      return await billingClient.getBillingDashboard(currentYear, currentMonth);
    },
  });

  const handlePrevMonth = () => {
    if (currentMonth === 1) {
      setCurrentMonth(12);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 12) {
      setCurrentMonth(1);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  // Group claims by patient and get status
  const claimsByPatient =
    claims?.reduce(
      (acc, claim) => {
        if (!acc[claim.patientId]) {
          acc[claim.patientId] = [];
        }
        acc[claim.patientId]!.push(claim);
        return acc;
      },
      {} as Record<string, BillingClaim[]>,
    ) || {};

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case "accepted":
        return "bg-green-100 text-green-800";
      case "submitted":
        return "bg-blue-100 text-blue-800";
      case "validated":
        return "bg-amber-100 text-amber-800";
      case "draft":
        return "bg-gray-100 text-gray-800";
      case "rejected":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      accepted: "✅ Akzeptiert",
      submitted: "📤 Eingereicht",
      validated: "✓ Validiert",
      draft: "✎ Entwurf",
      rejected: "❌ Abgelehnt",
    };
    return labels[status] || status;
  };

  const monthName = new Date(currentYear, currentMonth - 1).toLocaleString(
    "de-DE",
    {
      month: "long",
      year: "numeric",
    },
  );

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header with month navigation */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">Abrechnung</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
            >
              &lt;
            </button>
            <span className="px-3 py-1 font-medium text-center min-w-40">
              {monthName}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="px-3 py-1 bg-gray-200 rounded hover:bg-gray-300"
            >
              &gt;
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        {dashboard && (
          <div className="grid grid-cols-2 gap-2">
            <div className="p-2 bg-blue-50 rounded text-sm">
              <div className="text-gray-600">Offene Forderungen</div>
              <div className="text-xl font-bold text-blue-600">
                {dashboard.openClaims}
              </div>
            </div>
            <div className="p-2 bg-green-50 rounded text-sm">
              <div className="text-gray-600">Fehlerquote</div>
              <div className="text-xl font-bold text-green-600">
                {(dashboard.errorRate * 100).toFixed(1)}%
              </div>
            </div>
            <div className="p-2 bg-amber-50 rounded text-sm">
              <div className="text-gray-600">Ausstehende Kassen</div>
              <div className="text-xl font-bold text-amber-600">
                {dashboard.awaitingCassettes}
              </div>
            </div>
            <div className="p-2 bg-red-50 rounded text-sm">
              <div className="text-gray-600">Abgelehnt</div>
              <div className="text-xl font-bold text-red-600">
                {dashboard.rejectedCount}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Claims List */}
      <div className="flex-1 overflow-y-auto p-4">
        {isLoading && <div className="text-center text-gray-500">Laden...</div>}

        {claims && claims.length === 0 && (
          <div className="text-center text-gray-500 py-8">
            Keine Abrechnungen für {monthName}
          </div>
        )}

        <div className="space-y-3">
          {claims?.map((claim) => (
            <div
              key={claim.id}
              onClick={() => onSelectClaim?.(claim.id)}
              onKeyDown={(e) => e.key === "Enter" && onSelectClaim?.(claim.id)}
              className="p-3 border border-gray-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition cursor-pointer"
            >
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="font-medium text-gray-900">
                    Patient {claim.patientId.substring(0, 8)}
                  </div>
                  <div className="text-sm text-gray-600">
                    {claim.kostentraegerName}
                  </div>
                </div>
                <span
                  className={`px-2 py-1 rounded text-xs font-medium whitespace-nowrap ${getStatusColor(
                    claim.status,
                  )}`}
                >
                  {getStatusLabel(claim.status)}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <div className="text-gray-700">
                  {(claim.totalCents / 100).toFixed(2)}€
                </div>
                {claim.status === "draft" && (
                  <div className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">
                    ⚠ Fehler prüfen
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer with actions */}
      <div className="p-4 border-t border-gray-200 flex gap-2">
        <button
          type="button"
          className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded hover:bg-gray-300"
        >
          Periode abschließen
        </button>
        <button
          type="button"
          className="flex-1 px-4 py-2 bg-blue-500 text-white font-medium rounded hover:bg-blue-600"
        >
          DTA Export
        </button>
      </div>
    </div>
  );
}

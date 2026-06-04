"use client";
import { type BillingClaim, billingClient } from "@/lib/api/billing";
import { useQuery } from "@tanstack/react-query";
// @ts-nocheck
import { useState } from "react";
import { Euro, Download } from "lucide-react";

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
  const _claimsByPatient =
    claims?.reduce(
      (acc, claim) => {
        if (!acc[claim.patientId]) {
          acc[claim.patientId] = [];
        }
        acc[claim.patientId]!.push(claim);
        return acc;
      },
      {} as Record<string, BillingClaim[]>
    ) || {};

  // Get status color - Brand Guide v1.0.11 compliant
  const getStatusColor = (status: string) => {
    switch (status) {
      case "accepted":
        return "bg-[var(--status-live-bg)] text-[var(--status-live-text)] border-[var(--status-live-border)]";
      case "submitted":
        return "bg-[var(--status-planned-bg)] text-[var(--status-planned-text)] border-[var(--status-planned-border)]";
      case "validated":
        return "bg-[var(--status-waiting-bg)] text-[var(--status-waiting-text)] border-[var(--status-waiting-border)]";
      case "draft":
        return "bg-[var(--status-draft-bg)] text-[var(--status-draft-text)] border-[var(--status-draft-border)]";
      case "rejected":
        return "bg-[var(--status-conflict-bg)] text-[var(--status-conflict-text)] border-[var(--status-conflict-border)]";
      default:
        return "bg-[var(--status-inactive-bg)] text-[var(--status-inactive-text)] border-[var(--status-inactive-border)]";
    }
  };

  // Get Leistungsgrundlage pill style - Hebel 6 (Outline)
  // Brand Guide v1.0.12: Outline pills with §-Sigel
  const getLeistungsgrundlagePill = (type: string) => {
    const map: Record<string, { label: string; className: string }> = {
      sgb11: {
        label: "SGB XI",
        className: "bg-white text-[var(--lg-sgb11)] border-[var(--lg-sgb11)]",
      },
      sgb5: {
        label: "SGB V",
        className: "bg-white text-[var(--lg-sgb5)] border-[var(--lg-sgb5)]",
      },
      privat: {
        label: "Privat",
        className: "bg-white text-[var(--lg-privat)] border-[var(--lg-privat)]",
      },
      behilfe: {
        label: "Beihilfe",
        className: "bg-white text-[var(--lg-beihilfe)] border-[var(--lg-beihilfe)]",
      },
      selbstzahler: {
        label: "Selbstzahler",
        className: "bg-white text-[var(--lg-selbstzahler)] border-[var(--lg-selbstzahler)]",
      },
    };
    return map[type] || { label: type, className: "bg-white text-gray-700 border-gray-300" };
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

  const monthName = new Date(currentYear, currentMonth - 1).toLocaleString("de-DE", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="flex flex-col h-full bg-[var(--surface-warm-1)]">
      {/* Header with month navigation */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-[var(--brand-ink)]">Abrechnung</h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="px-3 py-1 bg-[var(--brand-mist)] text-[var(--brand-ink)] rounded hover:bg-gray-300 transition-colors"
              aria-label="Vorheriger Monat"
            >
              &lt;
            </button>
            <span className="px-3 py-1 font-medium text-center min-w-40 text-[var(--brand-ink)]">
              {monthName}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              className="px-3 py-1 bg-[var(--brand-mist)] text-[var(--brand-ink)] rounded hover:bg-gray-300 transition-colors"
              aria-label="Nächster Monat"
            >
              &gt;
            </button>
          </div>
        </div>

        {/* KPI Cards - Brand Guide v1.0.11 compliant */}
        {dashboard && (
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-5 shadow-sm">
              <div className="text-[11px] text-gray-500 uppercase tracking-[0.04em] mb-1">
                Offene Forderungen
              </div>
              <div className="text-[28px] font-bold text-[var(--brand-ink)] mt-1">
                {dashboard.openClaims}
              </div>
            </div>
            <div className="bg-[var(--status-live-bg)] rounded-lg border border-[var(--status-live-border)] p-5 shadow-sm">
              <div className="text-[11px] text-[var(--status-live-text)] uppercase tracking-[0.04em] mb-1 opacity-90">
                Fehlerquote
              </div>
              <div className="text-[28px] font-bold text-[var(--status-live-text)] mt-1">
                {(dashboard.errorRate * 100).toFixed(1)}%
              </div>
            </div>
            <div className="bg-[var(--status-waiting-bg)] rounded-lg border border-[var(--status-waiting-border)] p-5 shadow-sm">
              <div className="text-[11px] text-[var(--status-waiting-text)] uppercase tracking-[0.04em] mb-1 opacity-90">
                Ausstehende Kassen
              </div>
              <div className="text-[28px] font-bold text-[var(--status-waiting-text)] mt-1">
                {dashboard.awaitingCassettes}
              </div>
            </div>
            <div className="bg-[var(--status-conflict-bg)] rounded-lg border border-[var(--status-conflict-border)] p-5 shadow-sm">
              <div className="text-[11px] text-[var(--status-conflict-text)] uppercase tracking-[0.04em] mb-1 opacity-90">
                Abgelehnt
              </div>
              <div className="text-[28px] font-bold text-[var(--status-conflict-text)] mt-1">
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
          <div className="text-center text-gray-500 py-8">Keine Abrechnungen für {monthName}</div>
        )}

        <div className="space-y-3">
          {claims?.map((claim) => {
            const leistungsgrundlage = claim.leistungsgrundlage || "sgb11";
            const pillStyle = getLeistungsgrundlagePill(leistungsgrundlage);

            return (
              <button
                key={claim.id}
                type="button"
                onClick={() => onSelectClaim?.(claim.id)}
                onKeyDown={(e) => e.key === "Enter" && onSelectClaim?.(claim.id)}
                className="w-full text-left p-4 border border-gray-200 rounded-lg hover:border-[var(--brand-ink)] hover:bg-[var(--brand-mist)] transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:ring-offset-2 focus:ring-offset-white min-h-[44px]"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="font-semibold text-[var(--brand-ink)] truncate">
                        Patient {claim.patientId.substring(0, 8)}
                      </div>
                      {/* Hebel 6: Leistungsgrundlagen-Outline-Pille mit §-Sigel */}
                      <span
                        className={`px-2 py-0.5 text-xs font-medium border rounded-full bg-white flex-shrink-0 ${pillStyle.className}`}
                      >
                        <span className="font-semibold">§</span> {pillStyle.label}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 truncate">
                      {claim.kostentraegerName || claim.kostentraegerIk}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap border ${getStatusColor(
                      claim.status
                    )}`}
                  >
                    {getStatusLabel(claim.status)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <div className="font-medium text-[var(--brand-ink)] flex items-center gap-1.5">
                    <Euro
                      size={16}
                      className={
                        claim.totalCents >= 0
                          ? "text-[var(--status-success-text)]"
                          : "text-[var(--status-danger-text)]"
                      }
                    />
                    {(claim.totalCents / 100).toLocaleString("de-DE", {
                      style: "currency",
                      currency: "EUR",
                    })}
                  </div>
                  {claim.status === "draft" && (
                    <div className="text-xs bg-[var(--status-conflict-bg)] text-[var(--status-conflict-text)] px-2 py-1 rounded border border-[var(--status-conflict-border)]">
                      ⚠ Fehler prüfen
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer with actions - Brand Guide v1.0.11 compliant */}
      <div className="p-4 border-t border-gray-200 flex gap-3">
        <button
          type="button"
          className="flex-1 px-4 py-2.5 bg-[var(--brand-mist)] text-[var(--brand-ink)] font-medium rounded-lg hover:bg-[var(--gray-200)] transition-colors border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:ring-offset-2 focus:ring-offset-white"
        >
          Periode abschließen
        </button>
        <button
          type="button"
          className="flex-1 px-4 py-2.5 bg-[var(--brand-mist)] text-[var(--brand-ink)] font-medium rounded-lg hover:bg-[var(--gray-200)] transition-colors border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:ring-offset-2 focus:ring-offset-white flex items-center justify-center gap-2"
        >
          <Download size={16} />
          Export
        </button>
      </div>
    </div>
  );
}

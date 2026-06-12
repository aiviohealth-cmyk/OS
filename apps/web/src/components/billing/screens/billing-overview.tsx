"use client";
import { type BillingClaim, billingClient } from "@/lib/api/billing";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import {
  AlertTriangle,
  Euro,
  Download,
  FileText,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ArrowUp,
  ArrowDown,
  Calendar,
} from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { AivioDatePicker } from "@/components/ui/AivioDatePicker";
import { MiniSparkline } from "@/components/reporting/atoms/MiniSparkline";
import { useLoadingState } from "@/hooks/useLoadingState";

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
  const [loadStartTime, setLoadStartTime] = useState(Date.now());
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  const {
    data: claims,
    isLoading: claimsLoading,
    error: claimsError,
    refetch: refetchClaims,
  } = useQuery({
    queryKey: ["billing-claims", currentYear, currentMonth],
    queryFn: async () => {
      setLoadStartTime(Date.now());
      try {
        const response = await billingClient.listBillingClaims({
          periodId: `${currentYear}-${String(currentMonth).padStart(2, "0")}`,
        });
        return response.data || [];
      } catch (error) {
        console.error("Billing claims fetch error:", error);
        return [];
      }
    },
    retry: 2,
    staleTime: 5 * 60 * 1000,
  });

  const {
    data: dashboard,
    error: dashboardError,
    isError: isDashboardError,
    refetch: refetchDashboard,
  } = useQuery({
    queryKey: ["billing-dashboard", currentYear, currentMonth],
    queryFn: async () => {
      try {
        const result = await billingClient.getBillingDashboard(currentYear, currentMonth);
        return result;
      } catch (error) {
        console.error("Billing dashboard fetch error:", error);
        throw error;
      }
    },
    retry: 2,
    staleTime: 5 * 60 * 1000,
  });

  // Sparkline data is generated client-side based on dashboard data
  const sparklineData = dashboard
    ? Array.from({ length: 12 }, (_, i) => ({
        value: 50 + 30 * Math.sin(i + 1),
      }))
    : undefined;

  const loadingState = useLoadingState({ startTime: loadStartTime });
  const FETCH_TIMEOUT = 8000;

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (loadingState === "skeleton" || loadingState === "skeleton-progress") {
        setLoadStartTime(Date.now() - FETCH_TIMEOUT - 100);
      }
    }, FETCH_TIMEOUT);
    return () => clearTimeout(timeout);
  }, [loadingState]);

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

  const handleDateChange = (date: Date | null | undefined) => {
    if (date) {
      setCurrentYear(date.getFullYear());
      setCurrentMonth(date.getMonth() + 1);
      setIsDatePickerOpen(false);
    }
  };

  const monthName = new Date(currentYear, currentMonth - 1).toLocaleString("de-DE", {
    month: "long",
    year: "numeric",
  });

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

  const getLeistungsgrundlagePill = (type: string) => {
    const map: Record<string, { label: string; className: string }> = {
      sgb11: {
        label: "SGB XI",
        className: "bg-white text-[var(--lg-sgb11)] border-[var(--lg-sgb11)]",
      },
      sgb5: { label: "SGB V", className: "bg-white text-[var(--lg-sgb5)] border-[var(--lg-sgb5)]" },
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
      accepted: "Akzeptiert",
      submitted: "Eingereicht",
      validated: "Validiert",
      draft: "Entwurf",
      rejected: "Abgelehnt",
    };
    return labels[status] || status;
  };

  if (claimsError || dashboardError) {
    return (
      <div className="flex flex-col h-full bg-[var(--surface-warm-1)] p-4">
        <EmptyState
          icon={AlertTriangle}
          iconClassName="h-20 w-20 md:h-[120px] md:w-[120px] text-[var(--orange-500)]"
          title="Abrechnungsdaten nicht verfügbar"
          description="Die Abrechnungsdaten konnten nicht geladen werden. Bitte versuchen Sie es erneut."
          action={{
            label: "Erneut versuchen",
            onClick: () => {
              setLoadStartTime(Date.now());
              refetchClaims();
              refetchDashboard();
            },
          }}
          emptyStateType="error-empty"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[var(--surface-warm-1)]">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-lg font-bold text-[var(--brand-ink)]">Abrechnung</h1>
          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
                className="px-4 py-2 bg-[var(--brand-mist)] text-[var(--brand-ink)] rounded-lg hover:bg-gray-300 transition-colors min-h-[44px] flex items-center gap-2"
                aria-label="Monat auswählen"
              >
                <Calendar size={16} />
                <span className="font-medium capitalize">{monthName}</span>
                <ChevronDown size={16} />
              </button>
              {isDatePickerOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setIsDatePickerOpen(false)}
                    onKeyDown={(e) => e.key === "Escape" && setIsDatePickerOpen(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 z-50">
                    <AivioDatePicker
                      value={new Date(currentYear, currentMonth - 1)}
                      onChange={handleDateChange}
                    />
                  </div>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-2 bg-[var(--brand-mist)] text-[var(--brand-ink)] rounded hover:bg-gray-300 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Vorheriger Monat"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-2 bg-[var(--brand-mist)] text-[var(--brand-ink)] rounded hover:bg-gray-300 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Nächster Monat"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {loadingState === "skeleton" || loadingState === "skeleton-progress" ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton placeholders
              <div key={i} className="p-3 bg-gray-200 rounded-lg skeleton-shimmer min-h-[80px]" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div
              className="kpi-card kpi-card--hero p-6 bg-white rounded-xl border-[var(--border-default)] relative overflow-hidden"
              style={{ boxShadow: "var(--elev-2)" }}
            >
              <div className="text-xs uppercase tracking-[0.04em] font-medium text-gray-600 mb-1">
                Offene Forderungen
              </div>
              <div className="text-[48px] font-extrabold text-[var(--brand-ink)] relative z-10 flex items-baseline gap-2">
                {dashboard?.openClaims ?? 0}
                <span className="text-[13px] font-semibold text-gray-500 flex items-center gap-0.5">
                  <ArrowUp size={13} strokeWidth={2.5} />
                  12 %
                </span>
              </div>
              <div className="absolute bottom-2 right-2 w-[120px] h-8">
                <MiniSparkline data={sparklineData || []} color="var(--brand-ink)" />
              </div>
            </div>
            <div
              className="kpi-card p-4 bg-white rounded-lg border-[var(--border-default)] relative overflow-hidden"
              style={{ boxShadow: "var(--elev-1)" }}
            >
              <div className="text-xs uppercase tracking-[0.04em] font-medium text-gray-600 mb-1">
                Fehlerquote
              </div>
              <div className="text-[28px] font-semibold text-[var(--brand-ink)] relative z-10 flex items-baseline gap-2">
                {((dashboard?.errorRate ?? 0) * 100).toFixed(1)}%
                <span className="text-[13px] font-semibold text-gray-500 flex items-center gap-0.5">
                  <ArrowDown size={13} strokeWidth={2.5} />
                  +3 %
                </span>
              </div>
              <div className="absolute bottom-2 right-2 w-[120px] h-8">
                <MiniSparkline data={sparklineData || []} color="var(--brand-ink)" />
              </div>
            </div>
            <div
              className="kpi-card p-4 bg-white rounded-lg border-[var(--border-default)] relative overflow-hidden"
              style={{ boxShadow: "var(--elev-1)" }}
            >
              <div className="text-xs uppercase tracking-[0.04em] font-medium text-gray-600 mb-1">
                Ausstehende Kassen
              </div>
              <div className="text-[28px] font-semibold text-[var(--brand-ink)] relative z-10 flex items-baseline gap-2">
                {dashboard?.awaitingCassettes ?? 0}
                <span className="text-[13px] font-semibold text-gray-500 flex items-center gap-0.5">
                  <ArrowUp size={13} strokeWidth={2.5} />
                  +5 %
                </span>
              </div>
              <div className="absolute bottom-2 right-2 w-[120px] h-8">
                <MiniSparkline data={sparklineData || []} color="var(--brand-ink)" />
              </div>
            </div>
            <div
              className="kpi-card p-4 bg-white rounded-lg border-[var(--border-default)] relative overflow-hidden"
              style={{ boxShadow: "var(--elev-1)" }}
            >
              <div className="text-xs uppercase tracking-[0.04em] font-medium text-gray-600 mb-1">
                Abgelehnt
              </div>
              <div className="text-[28px] font-semibold text-[var(--brand-ink)] relative z-10 flex items-baseline gap-2">
                {dashboard?.rejectedCount ?? 0}
                <span className="text-[13px] font-semibold text-gray-500 flex items-center gap-0.5">
                  <ArrowDown size={13} strokeWidth={2.5} />
                  -2 %
                </span>
              </div>
              <div className="absolute bottom-2 right-2 w-[120px] h-8">
                <MiniSparkline data={sparklineData || []} color="var(--brand-ink)" />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loadingState === "spinner" && (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[var(--brand-ink)]" />
          </div>
        )}

        {loadingState === "skeleton" && (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key="skeleton-claims"
                className="p-4 border border-gray-200 rounded-lg bg-gray-200 skeleton-shimmer min-h-[120px]"
              />
            ))}
          </div>
        )}

        {claims &&
          claims.length === 0 &&
          loadingState !== "skeleton" &&
          loadingState !== "spinner" && (
            <EmptyState
              icon={FileText}
              title={`Noch keine Abrechnungen für ${monthName}`}
              description="Leistungen erfassen und Abrechnung starten"
              action={{
                label: "Leistung erfassen",
                onClick: () => {
                  const yearParam = String(currentYear);
                  const monthParam = String(currentMonth).padStart(2, "0");
                  window.location.href = `/leistungen/${yearParam}-${monthParam}`;
                },
              }}
              emptyStateType="empty-list"
            />
          )}

        {loadingState !== "skeleton" && loadingState !== "spinner" && (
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
                      className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap border ${getStatusColor(claim.status)}`}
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
        )}
      </div>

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

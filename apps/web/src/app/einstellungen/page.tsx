"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

function DisclaimerModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: custom modal overlay needs div for backdrop styling
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="restart-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <BackdropOverlay onClick={onCancel} className="bg-black/40" />
      <div className="relative z-10 bg-white dark:bg-[var(--surface-raised)] rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
        <h2
          id="restart-title"
          className="text-base font-semibold text-gray-900 dark:text-[var(--text-primary)]"
        >
          Einrichtungsassistent neu starten?
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Bereits gespeicherte Daten bleiben erhalten. Sie können den Assistenten jederzeit erneut
          abbrechen.
        </p>
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] bg-[var(--brand-ink)] text-white dark:text-[var(--surface-raised)] rounded-lg text-sm font-medium hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
          >
            Neu starten
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] bg-white dark:bg-[var(--surface-overlay)] text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[var(--surface-overlay)] rounded-lg text-sm font-medium hover:bg-gray-50 dark:hover:bg-[var(--surface-raised)] transition-colors"
          >
            Abbrechen
          </button>
        </div>
      </div>
    </div>
  );
}

export default function EinstellungenPage() {
  const router = useRouter();
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  async function handleRestartConfirm() {
    // Clear setup progress so wizard starts fresh
    const token = localStorage.getItem("auth-token");
    const rawTenant = localStorage.getItem("auth-tenant");
    if (rawTenant && token) {
      try {
        const tenant = JSON.parse(rawTenant) as { tenantId: string };
        await fetch(`${API_URL}/api/v1/tenants/${tenant.tenantId}/setup-progress`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            currentStep: 0,
            stepsCompleted: [],
            data: {},
          }),
        });
      } catch {
        // best-effort
      }
    }
    setShowDisclaimer(false);
    router.push("/onboarding/setup");
  }

  return (
    <>
      {showDisclaimer && (
        <DisclaimerModal
          onConfirm={handleRestartConfirm}
          onCancel={() => setShowDisclaimer(false)}
        />
      )}

      <div className="min-h-screen bg-gray-50 dark:bg-[var(--surface-base)] dark:text-[var(--text-primary)]">
        {/* Header */}
        <header className="bg-white dark:bg-[var(--surface-raised)] border-b border-gray-200 dark:border-[var(--surface-overlay)] px-4 py-4 flex items-center gap-3">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-[var(--surface-overlay)] transition-colors"
            aria-label="Zurück zum Dashboard"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-base font-semibold text-gray-900 dark:text-[var(--text-primary)]">
            Einstellungen
          </h1>
        </header>

        <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
          {/* Setup section */}
          <div className="bg-white dark:bg-[var(--surface-raised)] rounded-xl border border-gray-200 dark:border-[var(--surface-overlay)] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-gray-200 dark:border-[var(--surface-overlay)]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-gray-500">
                Einrichtung
              </p>
            </div>
            <div className="px-4 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-[var(--text-primary)]">
                  Einrichtungsassistent
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Unternehmensdaten, Teilmandant, Team, Kostenträger und Bankverbindung
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDisclaimer(true)}
                className="flex-shrink-0 h-9 px-3 bg-white dark:bg-[var(--surface-overlay)] border border-gray-300 dark:border-[var(--surface-overlay)] text-gray-700 dark:text-gray-300 rounded-lg text-xs font-medium hover:bg-gray-50 dark:hover:bg-[var(--surface-raised)] hover:border-gray-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
              >
                Neu starten
              </button>
            </div>
          </div>

          {/* Billing link */}
          <div className="bg-white dark:bg-[var(--surface-raised)] rounded-xl border border-gray-200 dark:border-[var(--surface-overlay)] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-gray-200 dark:border-[var(--surface-overlay)]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-gray-500">
                Abonnement
              </p>
            </div>
            <Link
              href="/settings/billing"
              className="px-4 py-4 flex items-center justify-between gap-4 hover:bg-gray-50 dark:hover:bg-[var(--surface-overlay)] transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-[var(--text-primary)]">
                  Abonnement &amp; Abrechnung
                </p>
                <p className="text-xs text-gray-500 mt-0.5">Plan, Rechnungen, SEPA-Mandat</p>
              </div>
              <svg
                className="w-4 h-4 text-gray-400 flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {/* Danger Zone */}
          <div className="border border-[var(--danger-zone-border)] rounded-xl overflow-hidden bg-[var(--danger-zone-bg)]">
            <div className="px-4 py-2.5 border-b border-[var(--danger-zone-border)]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-gray-500 dark:text-gray-400">
                Gefahrzone
              </p>
            </div>
            <div className="px-4 py-4">
              <p className="text-sm font-medium text-gray-900 dark:text-[var(--text-primary)] mb-1">
                Konto löschen
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-300 mb-3">
                Alle Daten werden unwiderruflich gelöscht. Diese Aktion kann nicht rückgängig
                gemacht werden.
              </p>
              <button
                type="button"
                className="h-9 px-4 bg-[var(--danger-zone-button)] text-white rounded-lg text-sm font-medium hover:bg-red-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
              >
                Konto löschen
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

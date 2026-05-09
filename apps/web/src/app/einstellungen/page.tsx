"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

function DisclaimerModal({
  onConfirm,
  onCancel,
}: {
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: custom modal overlay needs div for backdrop styling
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="restart-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
    >
      <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
        <h2
          id="restart-title"
          className="text-base font-semibold text-slate-900"
        >
          Einrichtungsassistent neu starten?
        </h2>
        <p className="text-sm text-slate-600">
          Bereits gespeicherte Daten bleiben erhalten. Sie können den
          Assistenten jederzeit erneut abbrechen.
        </p>
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Neu starten
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] bg-white text-slate-700 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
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
        await fetch(
          `${API_URL}/api/v1/tenants/${tenant.tenantId}/setup-progress`,
          {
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
          },
        );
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

      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 px-4 py-4 flex items-center gap-3">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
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
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </Link>
          <h1 className="text-base font-semibold text-slate-900">
            Einstellungen
          </h1>
        </header>

        <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
          {/* Setup section */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Einrichtung
              </p>
            </div>
            <div className="px-4 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Einrichtungsassistent
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Unternehmensdaten, Standort, Team, Kostenträger und
                  Bankverbindung
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDisclaimer(true)}
                className="flex-shrink-0 px-3 min-h-[36px] bg-white border border-slate-300 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50 hover:border-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Neu starten
              </button>
            </div>
          </div>

          {/* Billing link */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Abonnement
              </p>
            </div>
            <Link
              href="/settings/billing"
              className="px-4 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
            >
              <div>
                <p className="text-sm font-medium text-slate-900">
                  Abonnement &amp; Abrechnung
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Plan, Rechnungen, SEPA-Mandat
                </p>
              </div>
              <svg
                className="w-4 h-4 text-slate-400 flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

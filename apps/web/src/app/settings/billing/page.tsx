"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useBillingInfo } from "@/hooks/useSubscription";
import { subscriptionClient, formatEUR } from "@/lib/api/subscription";
import type { Invoice } from "@/lib/api/subscription";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300",
    trial: "bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300",
    past_due: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
    canceled: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
    suspended: "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300",
  };
  const label: Record<string, string> = {
    active: "Aktiv",
    trial: "Testphase",
    past_due: "Zahlung ausstehend",
    canceled: "Gekündigt",
    suspended: "Gesperrt",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${map[status] ?? map.canceled}`}
    >
      {label[status] ?? status}
    </span>
  );
}

function InvoiceStatusBadge({ status }: { status: Invoice["status"] }) {
  const map: Record<Invoice["status"], string> = {
    paid: "text-green-600 dark:text-green-400",
    open: "text-amber-600 dark:text-amber-400",
    void: "text-slate-400",
    uncollectible: "text-red-500",
  };
  const label: Record<Invoice["status"], string> = {
    paid: "Bezahlt",
    open: "Offen",
    void: "Storniert",
    uncollectible: "Uneinbringlich",
  };
  return <span className={`text-sm font-medium ${map[status]}`}>{label[status]}</span>;
}

export default function BillingSettingsPage() {
  const router = useRouter();
  const { data: billingInfo, isLoading, error } = useBillingInfo();
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalError, setPortalError] = useState(false);

  async function openPortal() {
    setPortalLoading(true);
    setPortalError(false);
    try {
      const { url } = await subscriptionClient.getPortalUrl();
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      setPortalError(true);
    } finally {
      setPortalLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <header className="sticky top-0 z-10 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Zurück"
          className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-50">Abrechnung</h1>
      </header>

      <main className="px-4 py-6 max-w-lg mx-auto space-y-6">
        {isLoading && (
          <div className="space-y-4 animate-pulse">
            <div className="h-32 rounded-2xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 p-4 text-sm text-red-700 dark:text-red-300">
            Abrechnungsdaten konnten nicht geladen werden. Bitte Seite neu laden.
          </div>
        )}

        {billingInfo && (
          <>
            {/* Current plan card */}
            <section aria-labelledby="plan-heading">
              <h2
                id="plan-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2"
              >
                Aktueller Plan
              </h2>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-slate-900 dark:text-slate-50">
                      {billingInfo.subscription.plan?.name ?? "Aivio Health"}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {billingInfo.subscription.plan?.interval === "annual"
                        ? "Jährliche Abrechnung"
                        : billingInfo.subscription.plan?.interval === "monthly"
                          ? "Monatliche Abrechnung"
                          : "Testzeitraum"}
                    </p>
                  </div>
                  <StatusBadge status={billingInfo.subscription.status} />
                </div>

                {billingInfo.subscription.currentPeriodEnd && (
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Nächste Abbuchung:{" "}
                    <span className="font-medium text-slate-900 dark:text-slate-50">
                      {new Date(billingInfo.subscription.currentPeriodEnd).toLocaleDateString(
                        "de-DE",
<<<<<<< HEAD
                        { day: "2-digit", month: "long", year: "numeric" }
=======
                        {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        }
>>>>>>> develop
                      )}
                    </span>
                  </p>
                )}

                {billingInfo.subscription.plan && (
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Preis:{" "}
                    <span className="font-medium text-slate-900 dark:text-slate-50">
                      {formatEUR(billingInfo.subscription.plan.amountCents)}
                      {billingInfo.subscription.plan.interval === "annual" ? "/Jahr" : "/Monat"}
                    </span>
                  </p>
                )}

                <button
                  type="button"
                  onClick={openPortal}
                  disabled={portalLoading}
                  className="w-full mt-1 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-sm py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60"
                >
                  {portalLoading ? "Wird geladen…" : "Plan ändern / Kündigen"}
                </button>

                {portalError && (
                  <p
                    role="alert"
                    className="text-xs text-red-600 dark:text-red-400 mt-1 text-center"
                  >
                    Portal konnte nicht geöffnet werden. Bitte versuchen Sie es erneut.
                  </p>
                )}
              </div>
            </section>

            {/* Payment method */}
            {billingInfo.paymentMethod && (
              <section aria-labelledby="payment-heading">
                <h2
                  id="payment-heading"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2"
                >
                  Zahlungsmethode
                </h2>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-xs font-bold text-slate-700 dark:text-slate-300 uppercase">
                      {billingInfo.paymentMethod.brand}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-50">
                        •••• {billingInfo.paymentMethod.last4}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {String(billingInfo.paymentMethod.expMonth).padStart(2, "0")}/
                        {billingInfo.paymentMethod.expYear}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={openPortal}
                    className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Aktualisieren
                  </button>
                </div>
              </section>
            )}

            {/* Invoice history */}
            <section aria-labelledby="invoices-heading">
              <h2
                id="invoices-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2"
              >
                Rechnungen
              </h2>

              {billingInfo.invoices.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  Noch keine Rechnungen vorhanden.
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                  {billingInfo.invoices.map((invoice) => (
                    <div
                      key={invoice.id}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-50 tabular-nums">
                          {formatEUR(invoice.amountCents)}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {new Date(invoice.date).toLocaleDateString("de-DE", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      </div>

                      <InvoiceStatusBadge status={invoice.status} />

                      {invoice.pdfUrl ? (
<<<<<<< HEAD
                        // biome-ignore lint/a11y/useAnchorContent: icon-only link; aria-label provides accessible name
=======
>>>>>>> develop
                        <a
                          href={invoice.pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
<<<<<<< HEAD
                          aria-label={`Rechnung vom ${new Date(invoice.date).toLocaleDateString("de-DE")} herunterladen`}
                          className="shrink-0 rounded-lg p-2 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
=======
                          className="shrink-0 rounded-lg p-2 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <span className="sr-only">PDF herunterladen</span>
>>>>>>> develop
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                            <polyline points="7 10 12 15 17 10" />
                            <line x1="12" y1="15" x2="12" y2="3" />
                          </svg>
                        </a>
                      ) : (
                        <span className="shrink-0 w-9" aria-hidden="true" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

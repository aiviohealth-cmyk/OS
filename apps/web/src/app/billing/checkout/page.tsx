"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import { PlanSelector } from "@/components/billing/checkout/PlanSelector";
import { CheckoutForm } from "@/components/billing/checkout/CheckoutForm";
import { subscriptionClient, formatEUR } from "@/lib/api/subscription";
import { useAvailablePlans } from "@/hooks/useSubscription";
import type { AvailablePlan } from "@/lib/api/subscription";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "");

function SuccessScreen() {
  const router = useRouter();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-slate-950 px-6 py-12">
      <div className="w-full max-w-sm text-center">
        <div className="flex justify-center mb-6">
          <div className="rounded-full bg-green-100 dark:bg-green-900 p-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-green-600 dark:text-green-400"
              aria-hidden="true"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50 mb-2">
          Abonnement aktiviert ✓
        </h1>
        <p className="text-slate-600 dark:text-slate-400 text-sm mb-8">
          Vielen Dank! Ihr Abonnement ist jetzt aktiv. Ihre erste Rechnung können Sie in den
          Abrechnungseinstellungen herunterladen.
        </p>
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => router.push("/settings/billing")}
            className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm py-3.5 transition-colors"
          >
            Rechnung anzeigen
          </button>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium text-sm py-3.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Zur App
          </button>
        </div>
      </div>
    </div>
  );
}

function CheckoutPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: plans, isLoading: plansLoading, error: plansError } = useAvailablePlans();
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [intentLoading, setIntentLoading] = useState(false);
  const [intentError, setIntentError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Detect 3DS2 redirect — Stripe appends ?redirect_status=succeeded after bank auth
  useEffect(() => {
    if (searchParams.get("redirect_status") === "succeeded") {
      setSuccess(true);
    }
  }, [searchParams]);

  useEffect(() => {
    if (plans && plans.length > 0 && !selectedPlanId) {
      const annual = plans.find((p: AvailablePlan) => p.interval === "annual");
<<<<<<< HEAD
      setSelectedPlanId(annual?.id ?? plans[0]?.id ?? null);
=======
      setSelectedPlanId(annual?.id ?? plans[0]!.id);
>>>>>>> develop
    }
  }, [plans, selectedPlanId]);

  useEffect(() => {
    if (!selectedPlanId) return;

    let cancelled = false;
    setClientSecret(null);
    setIntentError(null);
    setIntentLoading(true);

    subscriptionClient
      .createPaymentIntent({ planId: selectedPlanId })
      .then(({ clientSecret: cs }) => {
        if (!cancelled) setClientSecret(cs);
      })
      .catch(() => {
        if (!cancelled)
          setIntentError(
            "Zahlung konnte nicht initialisiert werden. Bitte versuchen Sie es erneut."
          );
      })
      .finally(() => {
        if (!cancelled) setIntentLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedPlanId]);

  const selectedPlan = plans?.find((p: AvailablePlan) => p.id === selectedPlanId);

  if (success) {
    return <SuccessScreen />;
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
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
          Abonnement wählen
        </h1>
      </header>

      <main className="px-4 py-6 max-w-lg mx-auto space-y-6">
        {plansLoading && (
          <div className="space-y-3 animate-pulse">
            <div className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800" />
            <div className="h-28 rounded-2xl bg-slate-100 dark:bg-slate-800" />
          </div>
        )}

        {plansError && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 p-4 text-sm text-red-700 dark:text-red-300">
            Pläne konnten nicht geladen werden. Bitte Seite neu laden.
          </div>
        )}

        {plans && plans.length > 0 && (
          <>
            <section aria-label="Plan auswählen">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 mb-3">
                Plan auswählen
              </h2>
              <PlanSelector
                plans={plans}
                selectedPlanId={selectedPlanId}
                onSelect={(id) => setSelectedPlanId(id)}
              />
            </section>

            {selectedPlan && (
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center justify-between">
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  {selectedPlan.interval === "monthly" ? "Monatlich" : "Jährlich"}
                </span>
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {formatEUR(selectedPlan.amountCents)}
                  {selectedPlan.interval === "annual" ? "/Jahr" : "/Monat"}
                </span>
              </div>
            )}

            {intentLoading && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-3 animate-pulse">
                <div className="h-10 rounded bg-slate-100 dark:bg-slate-800" />
                <div className="h-10 rounded bg-slate-100 dark:bg-slate-800" />
                <div className="h-12 rounded bg-slate-100 dark:bg-slate-800 mt-4" />
              </div>
            )}

            {intentError && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 p-3 text-sm text-red-700 dark:text-red-300"
              >
                {intentError}
              </div>
            )}

            {clientSecret && (
              <section aria-label="Zahlungsdetails">
                <Elements
                  stripe={stripePromise}
                  options={{
                    clientSecret,
                    locale: "de",
                    appearance: {
                      theme: "stripe",
                      variables: {
                        colorPrimary: "#2563EB",
                        borderRadius: "12px",
                        fontFamily: "system-ui, sans-serif",
                      },
                    },
                  }}
                >
                  <CheckoutForm onSuccess={() => setSuccess(true)} />
                </Elements>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white dark:bg-slate-950 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      }
    >
      <CheckoutPageContent />
    </Suspense>
  );
}

"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { loadStripe } from "@stripe/stripe-js";
import {
  Elements,
  IbanElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { apiClient } from "@/lib/api/client";
import { useAuth } from "@/hooks/useAuth";

const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? "",
);

const IBAN_ELEMENT_OPTIONS: Parameters<typeof IbanElement>[0]["options"] = {
  supportedCountries: ["SEPA"],
  placeholderCountry: "DE",
  style: {
    base: {
      color: "#1e293b",
      fontSize: "16px",
      fontFamily: "system-ui, -apple-system, sans-serif",
      "::placeholder": { color: "#94a3b8" },
      iconColor: "#64748b",
    },
    invalid: {
      color: "#ef4444",
      iconColor: "#ef4444",
    },
  },
};

function SepaForm() {
  const router = useRouter();
  const stripe = useStripe();
  const elements = useElements();
  const { user } = useAuth();

  const [holderName, setHolderName] = useState("");
  const [ibanComplete, setIbanComplete] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitLocked = useRef(false);

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!stripe || !elements || submitLocked.current || loading) return;

      const ibanElement = elements.getElement(IbanElement);
      if (!ibanElement) return;

      submitLocked.current = true;
      setLoading(true);
      setError(null);

      try {
        const { paymentMethod, error: stripeError } =
          await stripe.createPaymentMethod({
            type: "sepa_debit",
            sepa_debit: ibanElement,
            billing_details: {
              name: holderName.trim(),
              // Stripe requires email for SEPA Direct Debit
              email: user?.email ?? "",
            },
          });

        if (stripeError) {
          setError(
            stripeError.message ?? "IBAN konnte nicht verifiziert werden.",
          );
          return;
        }

        await apiClient.post("/api/onboarding/sepa/confirm", {
          paymentMethodId: paymentMethod!.id,
          holderName: holderName.trim(),
        });

        sessionStorage.setItem(
          "onboarding_toast",
          "Bankverbindung erfolgreich eingerichtet.",
        );
        router.push("/onboarding/stage2");
      } catch (err: unknown) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError("Unbekannter Fehler. Bitte erneut versuchen.");
        }
      } finally {
        setLoading(false);
        submitLocked.current = false;
      }
    },
    [stripe, elements, holderName, loading, router, user],
  );

  const canSubmit =
    !loading && holderName.trim().length > 0 && ibanComplete && !!stripe;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Account holder name */}
      <div>
        <label
          htmlFor="holder-name"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
        >
          Kontoinhaber
        </label>
        <input
          id="holder-name"
          type="text"
          autoComplete="name"
          required
          value={holderName}
          onChange={(e) => setHolderName(e.target.value)}
          placeholder="Max Mustermann"
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm text-slate-900 dark:text-slate-50 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
        />
      </div>

      {/* IBAN via Stripe IbanElement */}
      <div>
        <label
          htmlFor="iban-element"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
        >
          IBAN
        </label>
        <div
          id="iban-element"
          className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3.5"
        >
          <IbanElement
            options={IBAN_ELEMENT_OPTIONS}
            onChange={(event) => {
              setIbanComplete(event.complete);
              if (event.error) {
                setError(event.error.message ?? null);
              } else if (error) {
                setError(null);
              }
            }}
          />
        </div>
      </div>

      {/* SEPA mandate text — must be visible before submit */}
      <div className="rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-4">
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          Indem Sie auf „Mandat bestätigen" klicken, ermächtigen Sie aivio
          Health GmbH und Stripe, unseren Zahlungsdienstleister, Zahlungen von
          Ihrem Konto mittels SEPA-Lastschrift einzuziehen. Gleichzeitig weisen
          Sie Ihr Kreditinstitut an, die von Stripe auf Ihr Konto gezogenen
          Lastschriften einzulösen. Hinweis: Sie können innerhalb von acht
          Wochen, beginnend mit dem Belastungsdatum, die Erstattung des
          belasteten Betrages verlangen. Es gelten dabei die mit Ihrem
          Kreditinstitut vereinbarten Bedingungen.
        </p>
      </div>

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 p-3 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Submit — disabled until IBAN is complete and name is filled */}
      <button
        type="submit"
        disabled={!canSubmit}
        className="w-full rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm py-3.5 transition-colors flex items-center justify-center gap-2"
      >
        {loading && (
          <span
            className="inline-block h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin"
            aria-hidden="true"
          />
        )}
        {loading ? "Wird bestätigt…" : "Mandat bestätigen"}
      </button>
    </form>
  );
}

export default function SepaPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950">
      <header className="sticky top-0 z-10 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-3">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
          Bankverbindung einrichten
        </h1>
      </header>

      <main className="px-4 py-6 max-w-lg mx-auto">
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          Richten Sie Ihr SEPA-Lastschriftmandat ein, damit Zahlungen
          automatisch von Ihrem Konto eingezogen werden können.
        </p>

        <Elements
          stripe={stripePromise}
          options={{
            locale: "de",
            appearance: {
              theme: "stripe",
              variables: {
                colorPrimary: "#2563EB",
                borderRadius: "12px",
                fontFamily: "system-ui, -apple-system, sans-serif",
              },
            },
          }}
        >
          <SepaForm />
        </Elements>
      </main>
    </div>
  );
}

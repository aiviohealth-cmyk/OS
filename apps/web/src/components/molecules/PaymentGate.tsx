"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { subscriptionClient } from "@/lib/api/subscription";

interface PaymentRequiredDetail {
  trialExpired?: boolean;
  gracePeriodEndsAt?: string;
  message?: string;
}

function GracePeriodCountdown({ endsAt }: { endsAt: string }) {
  const [remaining, setRemaining] = useState(() => {
    const diff = new Date(endsAt).getTime() - Date.now();
    return Math.max(0, Math.floor(diff / 1000));
  });

  useEffect(() => {
    const initial = Math.max(
      0,
      Math.floor((new Date(endsAt).getTime() - Date.now()) / 1000),
    );
    if (initial <= 0) return;
    const id = setInterval(() => {
      setRemaining((prev) => {
        const next = prev - 1;
        if (next <= 0) clearInterval(id);
        return Math.max(0, next);
      });
    }, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);

  if (remaining <= 0) {
    return (
      <p className="text-sm text-red-200 mt-1">
        Ihre Kulanzfrist ist abgelaufen. Ihr Zugang ist gesperrt.
      </p>
    );
  }

  return (
    <p className="text-sm text-red-200 mt-1">
      Kulanzfrist endet in:{" "}
      <span className="font-semibold text-white tabular-nums">
        {days > 0 ? `${days}T ` : ""}
        {String(hours).padStart(2, "0")}:{String(minutes).padStart(2, "0")}
      </span>
    </p>
  );
}

export function PaymentGate() {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [detail, setDetail] = useState<PaymentRequiredDetail | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalError, setPortalError] = useState(false);

  useEffect(() => {
    function handlePaymentRequired(e: Event) {
      const customEvent = e as CustomEvent<PaymentRequiredDetail>;
      setDetail(customEvent.detail ?? {});
      setVisible(true);
    }
    window.addEventListener("payment:required", handlePaymentRequired);
    return () =>
      window.removeEventListener("payment:required", handlePaymentRequired);
  }, []);

  async function handlePortal() {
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

  if (!visible) return null;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="payment-gate-title"
      aria-describedby="payment-gate-desc"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-red-900 px-6 py-10"
    >
      <div className="w-full max-w-sm text-center">
        <div className="flex justify-center mb-6">
          <div className="rounded-full bg-red-700 p-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
        </div>

        <h1
          id="payment-gate-title"
          className="text-2xl font-bold text-white mb-2"
        >
          Zugang gesperrt
        </h1>

        <p
          id="payment-gate-desc"
          className="text-red-200 text-sm leading-relaxed"
        >
          {detail?.trialExpired
            ? "Ihr kostenloser Testzeitraum ist abgelaufen. Bitte wählen Sie ein Abonnement, um Aivio weiter zu nutzen."
            : "Für den weiteren Zugang ist eine aktive Zahlung erforderlich."}
        </p>

        {detail?.gracePeriodEndsAt && (
          <GracePeriodCountdown endsAt={detail.gracePeriodEndsAt} />
        )}

        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => router.push("/billing/checkout")}
            className="w-full rounded-xl bg-white text-red-900 font-semibold text-base py-3.5 transition-colors hover:bg-red-50 active:scale-95"
          >
            Jetzt bezahlen
          </button>

          <button
            type="button"
            onClick={handlePortal}
            disabled={portalLoading}
            className="w-full rounded-xl border border-red-400 text-red-200 font-medium text-sm py-3 transition-colors hover:bg-red-800 disabled:opacity-60"
          >
            {portalLoading ? "Wird geladen…" : "Zahlungsmethode aktualisieren"}
          </button>

          {portalError && (
            <p role="alert" className="text-xs text-red-300 text-center">
              Portal konnte nicht geöffnet werden. Bitte versuchen Sie es
              erneut.
            </p>
          )}
        </div>

        <p className="mt-8 text-xs text-red-300">
          Fragen?{" "}
          <a
            href="mailto:support@aivio.de"
            className="underline hover:text-white"
          >
            support@aivio.de
          </a>
        </p>
      </div>
    </div>
  );
}

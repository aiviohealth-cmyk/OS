"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSubscription } from "@/hooks/useSubscription";

const DISMISS_KEY = "trial-banner-dismissed-at";
const DISMISS_TTL_MS = 24 * 60 * 60 * 1000;

function isDismissed(): boolean {
  if (typeof window === "undefined") return false;
  const raw = localStorage.getItem(DISMISS_KEY);
  if (!raw) return false;
  return Date.now() - Number(raw) < DISMISS_TTL_MS;
}

export function TrialBanner() {
  const router = useRouter();
  const { data: subscription } = useSubscription();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(isDismissed());
  }, []);

  if (!subscription) return null;

  const { status, trialDaysRemaining } = subscription;

  const showBanner =
    (status === "trial" &&
      trialDaysRemaining !== null &&
      trialDaysRemaining <= 7) ||
    status === "suspended";

  if (!showBanner || dismissed) return null;

  const isExpired =
    status === "suspended" ||
    (trialDaysRemaining !== null && trialDaysRemaining <= 0);
  const isUrgent =
    isExpired || (trialDaysRemaining !== null && trialDaysRemaining <= 3);

  function handleDismiss() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setDismissed(true);
  }

  return (
    <div
      role="banner"
      className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-sm font-medium ${
        isUrgent ? "bg-red-600 text-white" : "bg-amber-400 text-amber-950"
      }`}
    >
      <span className="flex-1 text-center">
        {isExpired
          ? "Ihr Testzeitraum ist abgelaufen — jetzt abonnieren, um weiterzuarbeiten."
          : `Ihr Test endet in ${trialDaysRemaining} ${trialDaysRemaining === 1 ? "Tag" : "Tagen"} — Jetzt abonnieren`}
      </span>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => router.push("/billing/checkout")}
          className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
            isUrgent
              ? "bg-white text-red-600 hover:bg-red-50"
              : "bg-amber-950 text-amber-50 hover:bg-amber-900"
          }`}
        >
          Jetzt abonnieren
        </button>

        {!isExpired && (
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Banner schließen"
            className={`rounded p-0.5 transition-opacity hover:opacity-70 ${
              isUrgent ? "text-white" : "text-amber-950"
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

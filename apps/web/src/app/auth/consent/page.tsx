"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

function ConsentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState("");

  const provider = searchParams.get("provider") || "provider";
  const existingEmail = searchParams.get("email") || "Ihre E-Mail-Adresse";
  const pendingId = searchParams.get("pendingId") || "";
  const module = searchParams.get("module");

  const providerName =
    provider === "google"
      ? "Google"
      : provider === "microsoft"
        ? "Microsoft"
        : provider === "apple"
          ? "Apple"
          : provider;

  async function handleConfirm() {
    if (!pendingId) {
      setError("Verknüpfungs-ID fehlt. Bitte starten Sie den Vorgang erneut.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`${API_URL}/api/v1/auth/oauth/consent-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pendingId, password }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.accessToken && data.user) {
          localStorage.setItem("auth-token", data.accessToken);
          if (data.refreshToken) {
            localStorage.setItem("refresh-token", data.refreshToken);
          }
          document.cookie = `auth-token=${data.accessToken}; path=/; SameSite=Lax; max-age=900`;
        }
        router.push("/dashboard");
      } else {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || "Verknüpfung fehlgeschlagen");
      }
    } catch (err) {
      console.error("Consent error:", err);
      setError("Verknüpfung fehlgeschlagen. Bitte versuchen Sie es erneut.");
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-gray-200 p-8 max-w-md w-full">
        <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg
            className="w-6 h-6 text-amber-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-labelledby="warning-icon-title"
          >
            <title id="warning-icon-title">Warnung</title>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>

        <h2 className="text-lg font-semibold text-gray-800 text-center mb-2">
          E-Mail-Adresse bereits vorhanden
        </h2>

        <p className="text-sm text-gray-600 text-center mb-6">
          Die E-Mail-Adresse <strong>{existingEmail}</strong> ist bereits in einem anderen Konto
          registriert. Möchten Sie dieses Konto mit dem {providerName}-Konto verknüpfen?
        </p>

        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-4"
          >
            {error}
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
          <p className="text-xs text-blue-800">
            <strong>Hinweis:</strong> Durch die Verknüpfung können Sie sich mit beiden Methoden
            anmelden. Ihre bestehenden Daten bleiben erhalten.
          </p>
        </div>

        <div className="mb-4">
          <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
            Bestätigen Sie Ihr bestehendes Passwort für {existingEmail}
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Passwort eingeben"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            autoComplete="current-password"
          />
        </div>

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading || !password}
            className="w-full min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? "Wird verknüpft..." : "Ja, verknüpfen"}
          </button>

          <button
            type="button"
            onClick={() => router.push("/login")}
            disabled={isLoading}
            className="w-full min-h-[48px] bg-white text-gray-700 rounded-lg text-sm font-medium border border-gray-300 hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            Abbrechen
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ConsentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-8 max-w-md w-full text-center">
            <h2 className="text-lg font-semibold text-gray-800 mb-2">Wird geladen...</h2>
            <p className="text-sm text-gray-500">Bitte warten Sie einen Moment.</p>
          </div>
        </div>
      }
    >
      <ConsentContent />
    </Suspense>
  );
}

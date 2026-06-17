"use client";

import { Logo } from "@/components/atoms/Logo";
import { useToast } from "@/components/ui/Toaster";
import { requestPasswordReset } from "@/lib/api/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

export default function ResetPasswordPage() {
  const router = useRouter();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await requestPasswordReset(email);
      setSubmitted(true);
      toast.success("Wenn ein Konto mit dieser E-Mail existiert, erhalten Sie eine Reset-E-Mail.");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : null;
      if (message === "EMAIL_NOT_FOUND") {
        toast.success(
          "Wenn ein Konto mit dieser E-Mail existiert, erhalten Sie eine Reset-E-Mail."
        );
        setSubmitted(true);
      } else if (message === "CONNECTION_ERROR") {
        setError("Verbindungsfehler. Bitte erneut versuchen.");
      } else {
        setError("Passwort-Reset fehlgeschlagen. Bitte E-Mail-Adresse prüfen.");
      }
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <main
        className="min-h-screen bg-gray-50 flex flex-col items-center px-4 pb-8"
        style={{ paddingTop: "calc(24px + env(safe-area-inset-top, 0px))" }}
      >
        <div className="w-full max-w-sm">
          <div className="mb-8 flex justify-center p-3 sm:p-3">
            <Logo className="w-full max-w-[280px]" />
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-elev-1">
            <h2 className="text-lg font-semibold text-gray-800">E-Mail gesendet</h2>
            <p className="text-sm text-gray-600">
              Wenn ein Konto mit der E-Mail-Adresse{" "}
              <span className="font-medium text-gray-900">{email}</span> existiert, haben wir eine
              Nachricht mit weiteren Schritten gesendet.
            </p>
            <button
              type="button"
              onClick={() => router.push("/login")}
              className="w-full bg-brand-ink hover:bg-brand-slate text-white font-medium text-sm rounded-lg h-11 transition-colors"
            >
              Zurück zur Anmeldung
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      className="min-h-screen bg-gray-50 flex flex-col items-center px-4 pb-8"
      style={{ paddingTop: "calc(24px + env(safe-area-inset-top, 0px))" }}
    >
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center p-3 sm:p-3">
          <Logo className="w-full max-w-[280px]" />
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-elev-1"
        >
          <h2 className="text-lg font-semibold text-gray-800">Passwort zurücksetzen</h2>

          {error && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2"
            >
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="email" className="text-sm font-medium text-gray-700">
              E-Mail-Adresse
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ihre.email@beispiel.de"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm h-[44px] focus:outline-none focus:ring-2 focus:ring-brand-ink focus:border-transparent"
            />
            <p id="email-hint" className="text-xs text-gray-400">
              Geben Sie die E-Mail-Adresse Ihres Kontos ein.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-ink hover:bg-brand-slate disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm rounded-lg h-11 transition-colors"
          >
            {loading ? "Wird gesendet…" : "Reset-E-Mail senden"}
          </button>

          <div className="flex justify-center">
            <Link href="/login" className="text-sm font-medium text-brand-ink hover:underline">
              Zurück zur Anmeldung
            </Link>
          </div>
        </form>

        <p className="text-center text-xs text-gray-400 mt-4">
          Aivio Health · DSGVO-konform · Daten in der EU
        </p>
      </div>
    </main>
  );
}

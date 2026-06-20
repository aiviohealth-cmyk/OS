"use client";

import { Logo } from "@/components/atoms/Logo";
import { resetPassword } from "@/lib/api/auth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useEffect, useState } from "react";

function ConfirmResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isValidating, setIsValidating] = useState(true);

  const token = searchParams.get("token");
  const email = searchParams.get("email");
  const method = searchParams.get("method"); // 'email' or 'code'

  useEffect(() => {
    if (!token || !email) {
      setError("Ungültiger oder fehlender Reset-Link");
    }
    setIsValidating(false);
  }, [token, email]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!password) {
      setError("Bitte Passwort eingeben");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwörter stimmen nicht überein");
      return;
    }

    if (password.length < 8) {
      setError("Passwort muss mindestens 8 Zeichen lang sein");
      return;
    }

    if (!token || !email) {
      setError("Ungültiger Reset-Link");
      return;
    }

    setLoading(true);

    try {
      await resetPassword(token, email, password);
      setSubmitted(true);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "RESET_FAILED";
      if (msg === "TOKEN_EXPIRED" || msg === "TOKEN_INVALID") {
        setError("Dieser Link ist abgelaufen oder ungültig. Bitte fordern Sie einen neuen an.");
      } else {
        setError("Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.");
      }
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8 space-y-6">
          <div className="flex justify-center">
            <Logo className="h-8 w-auto" />
          </div>
          <div className="space-y-2 text-center">
            <h1 className="text-xl font-semibold text-brand-ink">Passwort erfolgreich geändert</h1>
            <p className="text-sm text-gray-500">
              Sie können sich jetzt mit Ihrem neuen Passwort anmelden.
            </p>
          </div>
          <Link
            href="/login"
            className="block w-full text-center py-2.5 px-4 rounded-lg bg-brand-ink text-white text-sm font-medium hover:bg-brand-slate transition-colors"
          >
            Zur Anmeldung
          </Link>
        </div>
      </main>
    );
  }

  if (isValidating) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-pulse text-sm text-gray-400">Lädt…</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-100 p-8 space-y-6">
        <div className="flex justify-center">
          <Logo className="h-8 w-auto" />
        </div>

        <div className="space-y-1">
          <h1 className="text-xl font-semibold text-brand-ink text-center">
            Neues Passwort festlegen
          </h1>
          <p className="text-sm text-gray-500 text-center">
            {method === "code"
              ? "Nach erfolgreicher Code-Prüfung können Sie nun Ihr Passwort zurücksetzen."
              : "Bitte geben Sie Ihr neues Passwort ein."}
          </p>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-100 px-4 py-3">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
              Neues Passwort
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mindestens 8 Zeichen"
              required
              minLength={8}
              disabled={loading || !!error}
              className="w-full h-11 px-3.5 rounded-lg border border-gray-200 bg-white text-sm text-brand-ink placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-ink/20 focus:border-brand-ink transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
              Passwort bestätigen
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Passwort wiederholen"
              required
              disabled={loading || !!error}
              className="w-full h-11 px-3.5 rounded-lg border border-gray-200 bg-white text-sm text-brand-ink placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-ink/20 focus:border-brand-ink transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !!error}
            className="w-full bg-brand-ink hover:bg-brand-slate disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm rounded-lg h-11 transition-colors"
          >
            {loading ? "Wird gespeichert…" : "Passwort festlegen"}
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

export default function ConfirmResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="animate-pulse text-sm text-gray-400">Lädt…</div>
        </main>
      }
    >
      <ConfirmResetPasswordForm />
    </Suspense>
  );
}

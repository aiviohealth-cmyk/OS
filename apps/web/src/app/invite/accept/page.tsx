"use client";

import { useState, type FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/atoms/Logo";
import { acceptInvite } from "@/lib/api/auth";

function AcceptInviteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const email = searchParams.get("email") ?? "";

  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isParamsValid = token.length > 0 && email.length > 0;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Das Passwort muss mindestens 8 Zeichen lang sein.");
      return;
    }

    if (password !== passwordConfirm) {
      setError("Die Passwörter stimmen nicht überein.");
      return;
    }

    setLoading(true);

    try {
      await acceptInvite(email, token, password);
      router.push(`/login?email=${encodeURIComponent(email)}&invited=1`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : null;
      if (message === "CONNECTION_ERROR") {
        setError("Verbindungsfehler. Bitte erneut versuchen.");
      } else if (message === "Invalid invite or already accepted") {
        setError(
          "Dieser Einladungslink ist ungültig oder wurde bereits verwendet.",
        );
      } else if (message === "Invalid invite token") {
        setError(
          "Ungültiger Einladungstoken. Bitte beim Administrator einen neuen Link anfordern.",
        );
      } else {
        setError(
          "Fehler beim Aktivieren des Kontos. Bitte den Administrator kontaktieren.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  if (!isParamsValid) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm text-center">
        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto">
          <svg
            className="w-6 h-6 text-red-600"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h2 className="text-lg font-semibold text-slate-800">
          Ungültiger Einladungslink
        </h2>
        <p className="text-sm text-slate-500">
          Dieser Link ist unvollständig oder beschädigt. Bitte verwenden Sie den
          vollständigen Link aus der Einladungs-E-Mail oder kontaktieren Sie
          Ihren Administrator.
        </p>
        <Link
          href="/login"
          className="inline-block text-sm text-blue-600 hover:underline font-medium"
        >
          Zur Anmeldung
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-800">
          Konto aktivieren
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Legen Sie ein Passwort für <strong>{email}</strong> fest.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2"
        >
          {error}
        </div>
      )}

      <div className="space-y-1">
        <label
          htmlFor="password"
          className="text-sm font-medium text-slate-700"
        >
          Neues Passwort
        </label>
        <input
          id="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mindestens 8 Zeichen"
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="passwordConfirm"
          className="text-sm font-medium text-slate-700"
        >
          Passwort bestätigen
        </label>
        <input
          id="passwordConfirm"
          type="password"
          autoComplete="new-password"
          required
          value={passwordConfirm}
          onChange={(e) => setPasswordConfirm(e.target.value)}
          placeholder="Passwort wiederholen"
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm rounded-lg py-2.5 transition-colors"
      >
        {loading ? "Konto wird aktiviert…" : "Konto aktivieren & anmelden"}
      </button>
    </form>
  );
}

export default function AcceptInvitePage() {
  return (
    <main
      className="min-h-screen bg-slate-50 flex flex-col items-center px-4 pb-8"
      style={{ paddingTop: "calc(24px + env(safe-area-inset-top, 0px))" }}
    >
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo className="w-[120px] md:w-[160px] lg:w-[180px]" />
        </div>

        <Suspense
          fallback={
            <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          }
        >
          <AcceptInviteForm />
        </Suspense>

        <p className="text-center text-xs text-slate-400 mt-4">
          Aivio Health · DSGVO-konform · Daten in der EU
        </p>
      </div>
    </main>
  );
}

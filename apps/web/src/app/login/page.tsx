"use client";

import { useState, type FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
<<<<<<< HEAD
=======
import Link from "next/link";
>>>>>>> develop
import { setStoredUser, getDefaultRouteForRole } from "@/lib/auth";
import { Logo } from "@/components/atoms/Logo";
import { login } from "@/lib/api/auth";

const COMPOSITE_ID_REGEX = /^\d+:\d+$/;

function isEmail(value: string): boolean {
  return value.includes("@");
}

function isCompositeId(value: string): boolean {
  return COMPOSITE_ID_REGEX.test(value);
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
<<<<<<< HEAD
  const [identifier, setIdentifier] = useState("");
=======
  const registered = searchParams.get("registered") === "1";
  const invited = searchParams.get("invited") === "1";
  const prefillEmail = searchParams.get("email") ?? "";
  const [identifier, setIdentifier] = useState(prefillEmail);
>>>>>>> develop
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function validateIdentifier(): string | null {
    if (!identifier) return null;
    if (isEmail(identifier) || isCompositeId(identifier)) return null;
    return "Bitte geben Sie Ihre Benutzer-ID im Format Mandant:Mitarbeiter ein (z.B. 1:42) oder Ihre E-Mail-Adresse.";
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const validationError = validateIdentifier();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    try {
      const { accessToken, refreshToken, user } = await login(identifier, password);

      localStorage.setItem("auth-token", accessToken);
      localStorage.setItem("refresh-token", refreshToken);
<<<<<<< HEAD
      setStoredUser({ ...user, isDemoTenant: user.isDemoTenant ?? false });
      // Set cookie for middleware route protection (Edge Runtime can't read localStorage)
      document.cookie = `auth-token=${accessToken}; path=/; SameSite=Lax; max-age=900`;

      // Clear any stale session-expired state from previous sessions
      window.dispatchEvent(new CustomEvent("session:restored"));

      router.push(getDefaultRouteForRole(user.role));
=======
      setStoredUser(user);
      // Set cookie for middleware route protection (Edge Runtime can't read localStorage)
      document.cookie = `auth-token=${accessToken}; path=/; SameSite=Lax; max-age=900`;

      const returnTo = searchParams.get("returnTo");
      const destination = returnTo?.startsWith("/") ? returnTo : getDefaultRouteForRole(user.role);
      router.push(destination);
>>>>>>> develop
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : null;
      if (message === "INVALID_CREDENTIALS") {
        setError("Benutzer-ID oder Passwort falsch.");
      } else if (message === "CONNECTION_ERROR") {
        setError("Verbindungsfehler. Bitte erneut versuchen.");
      } else {
        setError("Anmeldung fehlgeschlagen. Bitte Zugangsdaten prüfen.");
      }
    } finally {
      setLoading(false);
    }
  }

  const identifierIsComposite = isCompositeId(identifier);
  const showCompositeHint = identifier.length > 0 && !isEmail(identifier) && !identifierIsComposite;

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm"
    >
      <h2 className="text-lg font-semibold text-slate-800">Anmelden</h2>

<<<<<<< HEAD
=======
      {registered && (
        <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-3 py-2">
          Registrierung erfolgreich! Bitte melden Sie sich an.
        </div>
      )}

      {invited && (
        <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-3 py-2">
          Konto aktiviert! Bitte melden Sie sich mit Ihren neuen Zugangsdaten an.
        </div>
      )}

>>>>>>> develop
      {error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2"
        >
          {error}
        </div>
      )}

      <div className="space-y-1">
        <label htmlFor="identifier" className="text-sm font-medium text-slate-700">
          Benutzer-ID oder E-Mail
        </label>
        <input
          id="identifier"
          type="text"
          autoComplete="username"
          required
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          placeholder="z.B. 1:42"
          inputMode={identifierIsComposite ? "numeric" : "text"}
<<<<<<< HEAD
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
=======
          className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
            prefillEmail && identifier === prefillEmail
              ? "bg-slate-50 border-slate-300 text-slate-600"
              : "border-slate-200"
          }`}
>>>>>>> develop
          aria-describedby="identifier-hint"
        />
        {showCompositeHint ? (
          <p id="identifier-hint" className="text-xs text-amber-600">
            Format: Mandant:Mitarbeiter (z.B. <code>1:42</code>) oder E-Mail-Adresse
          </p>
<<<<<<< HEAD
=======
        ) : prefillEmail && identifier === prefillEmail ? (
          <p id="identifier-hint" className="text-xs text-blue-500">
            E-Mail aus Einladungslink vorausgefüllt — Sie können diese ändern.
          </p>
>>>>>>> develop
        ) : (
          <p id="identifier-hint" className="text-xs text-slate-400">
            Ihre Benutzer-ID erhalten Sie von Ihrem Administrator.
          </p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="password" className="text-sm font-medium text-slate-700">
          Passwort
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm rounded-lg py-2.5 transition-colors"
      >
        {loading ? "Anmeldung läuft…" : "Anmelden"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main
      className="min-h-screen bg-slate-50 flex flex-col items-center px-4 pb-8"
      style={{ paddingTop: "calc(24px + env(safe-area-inset-top, 0px))" }}
    >
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
<<<<<<< HEAD
          <Logo className="w-[120px] md:w-[160px] lg:w-[180px]" />
=======
          <Logo className="w-full max-w-[280px]" />
>>>>>>> develop
        </div>

        <Suspense
          fallback={
            <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          }
        >
          <LoginForm />
        </Suspense>

<<<<<<< HEAD
        <p className="text-center text-xs text-slate-400 mt-6">
=======
        <p className="text-center text-sm text-slate-500 mt-4">
          Noch kein Konto?{" "}
          <Link href="/signup" className="text-blue-600 hover:underline font-medium">
            Jetzt registrieren
          </Link>
        </p>

        <p className="text-center text-xs text-slate-400 mt-4">
>>>>>>> develop
          Aivio Health · DSGVO-konform · Daten in der EU
        </p>
      </div>
    </main>
  );
}

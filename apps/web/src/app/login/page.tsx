"use client";

import { Logo } from "@/components/atoms/Logo";
import { Eye, EyeOff } from "@/components/icons/lucide-compat";
import { login } from "@/lib/api/auth";
import { getDefaultRouteForRole, setStoredUser } from "@/lib/auth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useState } from "react";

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
  const registered = searchParams.get("registered") === "1";
  const invited = searchParams.get("invited") === "1";
  const prefillEmail = searchParams.get("email") ?? "";
  const [identifier, setIdentifier] = useState(prefillEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
      setStoredUser(user);
      // Set cookie for middleware route protection (Edge Runtime can't read localStorage)
      document.cookie = `auth-token=${accessToken}; path=/; SameSite=Lax; max-age=900`;

      const returnTo = searchParams.get("returnTo");
      const destination = returnTo?.startsWith("/") ? returnTo : getDefaultRouteForRole(user.role);
      router.push(destination);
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
      className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-[var(--elev-1)]"
    >
      <h2 className="text-lg font-semibold text-gray-800">Anmelden</h2>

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

      {error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2"
        >
          {error}
        </div>
      )}

      <div className="space-y-1">
        <label htmlFor="identifier" className="text-sm font-medium text-gray-700">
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
          className={`w-full border rounded-lg px-3 py-2 text-sm h-[44px] focus:outline-none focus:ring-2 focus:ring-brand-ink focus:border-transparent ${
            prefillEmail && identifier === prefillEmail
              ? "bg-gray-50 border-gray-300 text-gray-600"
              : "border-gray-300"
          }`}
          aria-describedby="identifier-hint"
        />
        {showCompositeHint ? (
          <p id="identifier-hint" className="text-xs text-amber-600">
            Format: Mandant:Mitarbeiter (z.B. <code>1:42</code>) oder E-Mail-Adresse
          </p>
        ) : prefillEmail && identifier === prefillEmail ? (
          <p id="identifier-hint" className="text-xs text-[var(--brand-ink)]">
            E-Mail aus Einladungslink vorausgefüllt — Sie können diese ändern.
          </p>
        ) : (
          <p id="identifier-hint" className="text-xs text-gray-400">
            Ihre Benutzer-ID erhalten Sie von Ihrem Administrator.
          </p>
        )}
      </div>

      <div className="space-y-1">
        <label htmlFor="password" className="text-sm font-medium text-gray-700">
          Passwort
        </label>
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 text-sm h-[44px] focus:outline-none focus:ring-2 focus:ring-brand-ink focus:border-transparent"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none focus:text-gray-600"
            aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
          >
            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
        <div className="flex justify-end">
          <Link
            href="/reset-password"
            className="text-sm font-medium text-brand-ink hover:underline"
          >
            Passwort vergessen?
          </Link>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-brand-kit hover:bg-brand-slate disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm rounded-lg h-11 transition-colors"
      >
        {loading ? "Anmeldung läuft…" : "Anmelden"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main
      className="min-h-screen bg-gray-50 flex flex-col items-center px-4 pb-8"
      style={{ paddingTop: "calc(24px + env(safe-area-inset-top, 0px))" }}
    >
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center p-3 sm:p-3">
          <Logo className="w-full max-w-[280px]" />
        </div>

        <Suspense
          fallback={
            <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4 shadow-[var(--elev-1)]">
              <div className="h-6 w-24 bg-gray-200 rounded animate-pulse" />
              <div className="space-y-1">
                <div className="h-4 w-40 bg-gray-200 rounded animate-pulse" />
                <div className="h-11 w-full bg-gray-200 rounded-lg animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                <div className="h-11 w-full bg-gray-200 rounded-lg animate-pulse" />
              </div>
              <div className="h-11 w-full bg-gray-200 rounded-lg animate-pulse" />
            </div>
          }
        >
          <LoginForm />
        </Suspense>

        <p className="text-center text-sm text-gray-500 mt-4">
          Noch kein Konto?{" "}
          <Link href="/signup" className="text-brand-ink hover:underline font-medium">
            Jetzt registrieren
          </Link>
        </p>

        <p className="text-center text-xs text-gray-400 mt-4">
          Aivio Health · DSGVO-konform · Daten in der EU
        </p>
      </div>
    </main>
  );
}

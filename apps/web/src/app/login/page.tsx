"use client";

import { useState, type FormEvent, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { setStoredUser, getDefaultRouteForRole } from "@/lib/auth";
import { Logo } from "@/components/atoms/Logo";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, tenantId }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body?.message || "Anmeldung fehlgeschlagen. Bitte Zugangsdaten prüfen.");
        return;
      }

      const { accessToken, refreshToken, user } = await res.json();
      localStorage.setItem("auth-token", accessToken);
      localStorage.setItem("refresh-token", refreshToken);
      setStoredUser(user);
      // Set cookie for middleware route protection (Edge Runtime can't read localStorage)
      document.cookie = `auth-token=${accessToken}; path=/; SameSite=Lax; max-age=900`;

      const returnTo = searchParams.get("returnTo");
      const destination = returnTo?.startsWith("/") ? returnTo : getDefaultRouteForRole(user.role);
      router.push(destination);
    } catch {
      setError("Verbindungsfehler. Bitte erneut versuchen.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm"
    >
      <h2 className="text-lg font-semibold text-slate-800">Anmelden</h2>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <div className="space-y-1">
        <label htmlFor="tenantId" className="text-sm font-medium text-slate-700">
          Mandanten-ID
        </label>
        <input
          id="tenantId"
          type="text"
          autoComplete="organization"
          required
          value={tenantId}
          onChange={(e) => setTenantId(e.target.value)}
          placeholder="z.B. pflegedienst-xyz"
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      </div>

      <div className="space-y-1">
        <label htmlFor="email" className="text-sm font-medium text-slate-700">
          E-Mail
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@pflegedienst.de"
          className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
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
          <Logo className="w-[120px] md:w-[160px] lg:w-[180px]" />
        </div>

        <Suspense
          fallback={
            <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          }
        >
          <LoginForm />
        </Suspense>

        <p className="text-center text-xs text-slate-400 mt-6">
          Aivio Health · DSGVO-konform · Daten in der EU
        </p>
      </div>
    </main>
  );
}

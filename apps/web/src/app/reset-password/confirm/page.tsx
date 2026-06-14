"use client";

import { Logo } from "@/components/atoms/Logo";
import { resetPassword } from "@/lib/api/auth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useState } from "react";

function ResetPasswordConfirmForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!token) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-destructive">
          Ungültiger Link. Bitte fordern Sie einen neuen Passwort-Zurücksetzen-Link an.
        </p>
        <Link
          href="/reset-password"
          className="block w-full text-center py-2.5 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
        >
          Neuen Link anfordern
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword !== confirmPassword) {
      setError("Die Passwörter stimmen nicht überein.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Das Passwort muss mindestens 8 Zeichen lang sein.");
      return;
    }

    setSubmitting(true);

    try {
      await resetPassword(token, newPassword);
      router.push("/login?passwordReset=1");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "RESET_FAILED";
      if (msg === "TOKEN_EXPIRED" || msg === "TOKEN_INVALID") {
        setError("Dieser Link ist abgelaufen oder ungültig. Bitte fordern Sie einen neuen an.");
      } else if (msg === "CONNECTION_ERROR") {
        setError("Verbindungsfehler. Bitte Internetverbindung prüfen.");
      } else {
        setError("Ein Fehler ist aufgetreten. Bitte versuchen Sie es erneut.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-muted-foreground mb-4">
        Wählen Sie ein neues Passwort für Ihr Konto.
      </p>

      <div>
        <label htmlFor="newPassword" className="block text-sm font-medium text-foreground mb-1.5">
          Neues Passwort
        </label>
        <input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="w-full px-3 py-2.5 rounded-lg border border-input bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-colors"
          placeholder="Mindestens 8 Zeichen"
        />
      </div>

      <div>
        <label
          htmlFor="confirmPassword"
          className="block text-sm font-medium text-foreground mb-1.5"
        >
          Passwort bestätigen
        </label>
        <input
          id="confirmPassword"
          type="password"
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className="w-full px-3 py-2.5 rounded-lg border border-input bg-background text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-colors"
          placeholder="Passwort wiederholen"
        />
      </div>

      {error && (
        <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">{error}</p>
      )}

      <button
        type="submit"
        disabled={submitting || !newPassword || !confirmPassword}
        className="w-full py-2.5 px-4 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {submitting ? "Wird gespeichert…" : "Passwort ändern"}
      </button>

      <div className="text-center pt-1">
        <Link
          href="/login"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Zurück zum Login
        </Link>
      </div>
    </form>
  );
}

export default function ResetPasswordConfirmPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <Logo />
        </div>

        <div className="bg-card border border-border rounded-xl p-8 shadow-sm">
          <h1 className="text-xl font-semibold text-foreground mb-2">Neues Passwort setzen</h1>
          <Suspense fallback={<p className="text-sm text-muted-foreground">Lädt…</p>}>
            <ResetPasswordConfirmForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

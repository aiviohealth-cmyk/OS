"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { TriangleAlert } from "@/components/icons/lucide-compat";
import styles from "./consent.module.css";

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
    <div className={styles["consent-root"]}>
      <div className={styles["consent-card"]}>
        <div className={styles["icon-wrap"]}>
          <TriangleAlert className={styles["icon-warning"]} />
        </div>

        <h2 className={styles["title"]}>E-Mail-Adresse bereits vorhanden</h2>

        <p className={styles["description"]}>
          Die E-Mail-Adresse <strong>{existingEmail}</strong> ist bereits in einem anderen Konto
          registriert. Möchten Sie dieses Konto mit dem {providerName}-Konto verknüpfen?
        </p>

        {error && (
          <div role="alert" className={styles["alert-error"]}>
            {error}
          </div>
        )}

        <div className={styles["info-box"]}>
          <p className={styles["info-text"]}>
            <strong>Hinweis:</strong> Durch die Verknüpfung können Sie sich mit beiden Methoden
            anmelden. Ihre bestehenden Daten bleiben erhalten.
          </p>
        </div>

        <div className={styles["field"]}>
          <label className={styles["field-label"]} htmlFor="password">
            Bestätigen Sie Ihr bestehendes Passwort für {existingEmail}
          </label>
          <div className={styles["input-wrap"]}>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Passwort eingeben"
              className={styles["input"]}
              autoComplete="current-password"
            />
          </div>
        </div>

        <div className={styles["actions"]}>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isLoading || !password}
            className={styles["btn-primary"]}
          >
            {isLoading ? "Wird verknüpft..." : "Ja, verknüpfen"}
          </button>

          <button
            type="button"
            onClick={() => router.push("/login")}
            disabled={isLoading}
            className={styles["btn-secondary"]}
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
        <div className={styles["consent-root"]}>
          <div className={styles["consent-card"]}>
            <h2 className={styles["title"]}>Wird geladen...</h2>
            <p className={styles["description"]}>Bitte warten Sie einen Moment.</p>
          </div>
        </div>
      }
    >
      <ConsentContent />
    </Suspense>
  );
}

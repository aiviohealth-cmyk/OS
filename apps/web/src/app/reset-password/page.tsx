"use client";

import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import { useToast } from "@/components/ui/Toaster";
import { Lock, MapPin, Shield } from "@/components/icons/lucide-compat";
import { requestPasswordReset, verifyResetCode } from "@/lib/api/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import styles from "./reset-password.module.css";

type Tab = "email" | "code";

export default function ResetPasswordPage() {
  const router = useRouter();
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<Tab>("email");
  const [email, setEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [codeExpiry, setCodeExpiry] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);

  async function handleEmailSubmit(e: FormEvent) {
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
          "Wenn ein Konto mit der E-Mail-Adresse existiert, erhalten Sie eine Reset-E-Mail."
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

  async function handleCodeSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const result = await verifyResetCode(resetCode.toUpperCase());
      // Redirect to confirm page with reset token
      router.push(
        `/reset-password/confirm?token=${result.resetToken}&email=${encodeURIComponent(result.email)}&method=code`
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : null;
      if (message === "CODE_NOT_FOUND") {
        setError("Dieser Code existiert nicht. Bitte überprüfen Sie den Code.");
      } else if (message === "CODE_EXPIRED") {
        setError("Dieser Code ist abgelaufen. Bitte fordern Sie einen neuen Code an.");
      } else if (message === "CODE_ALREADY_USED") {
        setError("Dieser Code wurde bereits verwendet.");
      } else if (message === "CONNECTION_ERROR") {
        setError("Verbindungsfehler. Bitte erneut versuchen.");
      } else {
        setError("Ungültiger Code. Bitte überprüfen Sie die Eingabe.");
      }
      setLoading(false);
    }
  }

  useEffect(() => {
    if (activeTab === "code" && codeExpiry) {
      const updateTimer = () => {
        const now = Date.now();
        const diff = codeExpiry - now;
        if (diff > 0) {
          setTimeLeft(Math.floor(diff / 1000));
        } else {
          setTimeLeft(0);
        }
      };

      updateTimer();
      const interval = setInterval(updateTimer, 1000);
      return () => clearInterval(interval);
    }
  }, [activeTab, codeExpiry]);

  function formatTimeLeft(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }

  if (submitted) {
    return (
      <div className={styles["reset-root"]}>
        {/* Aurora Background */}
        <div className={styles["aurora-bg"]} />
        <div className={styles["aurora-veil"]} />
        <div className={styles["aurora-grain"]} />

        {/* Hero Panel (Left) */}
        <div className={styles["hero-panel"]}>
          <div className={styles["content-wrapper"]}>
            <div className={styles["hero-stack"]}>
              <div className={styles["brand-block"]}>
                {/* AtmenderRing */}
                <div className={styles["ring-host"]}>
                  <AtmenderRing size="xl" darkCore />
                </div>

                {/* Wordmark - white on dark (board wordmark with O, stacked layout needs mit-O variant) */}
                <img
                  src="/logo/orai-care-wordmark-board-dark.svg"
                  alt="Orai care"
                  className={styles["brand-wordmark"]}
                />

                {/* Tagline */}
                <p className={styles["brand-tagline"]}>AI-Native Cloud-Software</p>
              </div>

              {/* Trust Row */}
              <div className={styles["trust-row"]}>
                <div className={styles["trust-item"]}>
                  <Shield />
                  <span>DSGVO</span>
                </div>
                <div className={styles["trust-dot"]} />
                <div className={styles["trust-item"]}>
                  <Lock />
                  <span>Hosting DE</span>
                </div>
                <div className={styles["trust-dot"]} />
                <div className={styles["trust-item"]}>
                  <MapPin />
                  <span>SSL/TLS</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Auth Panel (Right) */}
        <div className={styles["auth-panel"]}>
          <div className={styles["auth-card-wrapper"]}>
            <div className={styles["auth-card"]}>
              <div className={styles["title"]}>E-Mail gesendet</div>
              <p className={styles["text"]}>
                Wenn ein Konto mit der E-Mail-Adresse{" "}
                <span className={styles["text-highlight"]}>{email}</span> existiert, haben wir eine
                Nachricht mit weiteren Schritten gesendet.
              </p>
              <button
                type="button"
                onClick={() => router.push("/login")}
                className={styles["btn-primary"]}
              >
                Zurück zur Anmeldung
                <span className={styles["arrow"]}>→</span>
              </button>
            </div>
          </div>

          {/* Footer */}
          <div className={styles["login-footer"]}>© 2026 Orai GmbH · Berlin · v1.4.2</div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles["reset-root"]}>
      {/* Aurora Background */}
      <div className={styles["aurora-bg"]} />
      <div className={styles["aurora-veil"]} />
      <div className={styles["aurora-grain"]} />

      {/* Hero Panel (Left) */}
      <div className={styles["hero-panel"]}>
        <div className={styles["content-wrapper"]}>
          <div className={styles["hero-stack"]}>
            <div className={styles["brand-block"]}>
              {/* AtmenderRing */}
              <div className={styles["ring-host"]}>
                <AtmenderRing size="xl" darkCore />
              </div>

              {/* Wordmark - white on dark (board wordmark with O, stacked layout needs mit-O variant) */}
              <img
                src="/logo/orai-care-wordmark-board-dark.svg"
                alt="Orai care"
                className={styles["brand-wordmark"]}
              />

              {/* Tagline */}
              <p className={styles["brand-tagline"]}>AI-Native Cloud-Software</p>
            </div>

            {/* Trust Row */}
            <div className={styles["trust-row"]}>
              <div className={styles["trust-item"]}>
                <Shield />
                <span>DSGVO</span>
              </div>
              <div className={styles["trust-dot"]} />
              <div className={styles["trust-item"]}>
                <Lock />
                <span>Hosting DE</span>
              </div>
              <div className={styles["trust-dot"]} />
              <div className={styles["trust-item"]}>
                <MapPin />
                <span>SSL/TLS</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Auth Panel (Right) */}
      <div className={styles["auth-panel"]}>
        <div className={styles["auth-card-wrapper"]}>
          <div className={styles["auth-card"]}>
            <div className={styles["title"]}>Passwort zurücksetzen</div>

            {/* Tab Switcher */}
            <div className={styles["tab-switcher"]} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "email"}
                aria-controls="email-panel"
                onClick={() => setActiveTab("email")}
                className={`${styles.tabBtn}${activeTab === "email" ? ` ${styles.tabBtnActive}` : ""}`}
              >
                Per E-Mail
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "code"}
                aria-controls="code-panel"
                onClick={() => setActiveTab("code")}
                className={`${styles.tabBtn}${activeTab === "code" ? ` ${styles.tabBtnActive}` : ""}`}
              >
                Einmal-Code
              </button>
            </div>

            {error && (
              <div className={styles["alert-error"]} role="alert">
                {error}
              </div>
            )}

            {/* Email Tab */}
            {activeTab === "email" && (
              <div
                id="email-panel"
                role="tabpanel"
                aria-labelledby="tab-email"
                className={styles["email-tab-panel"]}
              >
                <form className={styles["auth-form"]} onSubmit={handleEmailSubmit}>
                  <div className={styles["field"]}>
                    <label className={styles["field-label"]} htmlFor="email">
                      E-Mail-Adresse
                    </label>
                    <div className={styles["input-wrap"]}>
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="ihre.email@beispiel.de"
                      />
                    </div>
                    <p className={styles["field-hint"]}>
                      Geben Sie die E-Mail-Adresse Ihres Kontos ein.
                    </p>
                  </div>

                  <button type="submit" disabled={loading} className={styles["btn-primary"]}>
                    {loading ? "Wird gesendet…" : "Reset-E-Mail senden"}
                    <span className={styles["arrow"]}>→</span>
                  </button>

                  <div className={styles["link-row"]}>
                    <Link href="/login" className={styles["field-link"]}>
                      Zurück zur Anmeldung
                    </Link>
                  </div>
                </form>
              </div>
            )}

            {/* Code Tab */}
            {activeTab === "code" && (
              <div
                id="code-panel"
                role="tabpanel"
                aria-labelledby="tab-code"
                className={styles["code-tab-panel"]}
              >
                <form className={styles["auth-form"]} onSubmit={handleCodeSubmit}>
                  <div className={styles["field"]}>
                    <label className={styles["field-label"]} htmlFor="code">
                      Einmal-Code
                    </label>
                    <div className={styles["input-wrap"]}>
                      <input
                        id="code"
                        type="text"
                        autoComplete="off"
                        required
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value.toUpperCase())}
                        placeholder="8-ZEICHEN-CODE"
                        maxLength={8}
                        pattern="[A-Z0-9]{8}"
                      />
                    </div>
                    <p className={styles["field-hint"]}>
                      Geben Sie den 8-stelligen Code ein, den Sie von Ihrem Admin erhalten haben.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || resetCode.length !== 8}
                    className={styles["btn-primary"]}
                  >
                    {loading ? "Wird geprüft…" : "Code prüfen"}
                    <span className={styles["arrow"]}>→</span>
                  </button>

                  {codeExpiry && timeLeft > 0 && (
                    <div className={styles["timer-hint"]} data-testid="timer-display">
                      ⏱ Code noch {formatTimeLeft(timeLeft)} gültig
                    </div>
                  )}

                  <div className={styles["link-row"]}>
                    <Link href="/login" className={styles["field-link"]}>
                      Zurück zur Anmeldung
                    </Link>
                  </div>

                  <div className={styles["admin-fallback"]}>
                    <p className={styles["admin-fallback-text"]}>
                      Sie haben keinen Code?{" "}
                      <a href="mailto:support@orai.care" className={styles["admin-fallback-link"]}>
                        Admin kontaktieren
                      </a>
                    </p>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className={styles["login-footer"]}>© 2026 Orai GmbH · Berlin · v1.4.2</div>
      </div>
    </div>
  );
}

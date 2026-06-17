"use client";

import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import {
  Eye,
  EyeOff,
  Fingerprint,
  Shield,
  Lock,
  MapPin,
  BadgeCheck,
} from "@/components/icons/lucide-compat";
import { login } from "@/lib/api/auth";
import { getDefaultRouteForRole, setStoredUser } from "@/lib/auth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useState, useEffect } from "react";
import styles from "./login.module.css";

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
  const [isWebAuthnAvailable, setIsWebAuthnAvailable] = useState(false);

  useEffect(() => {
    setIsWebAuthnAvailable(typeof window !== "undefined" && "PublicKeyCredential" in window);
  }, []);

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

  const handleLangSwitch = (lang: string) => {
    document.cookie = `locale=${lang}; path=/; max-age=31536000`;
    window.location.reload();
  };

  return (
    <div className={styles["login-page"]}>
      {/* Left Panel: Brand (50%) */}
      <div className={styles["brand-panel"]}>
        {/* Aurora Background Effect */}
        <div className={styles["brand-aurora"]} />

        {/* Brand Content */}
        <div className={styles["brand-content"]}>
          <div className={styles["brand-logo-row"]}>
            <AtmenderRing size="xl" darkCore />
            <img
              src="/wordmark-aivio-care-white.png"
              alt="AIvio care"
              className={styles["brand-wordmark"]}
            />
          </div>
          <p className={styles["brand-tagline"]}>AI-Native Cloud-Software</p>

          {/* Trust Row */}
          <div className={styles["brand-trust-row"]}>
            <div className={styles["brand-trust-item"]}>
              <Shield className="w-4 h-4" />
              <span>DSGVO</span>
            </div>
            <div className={styles["brand-trust-item"]}>
              <Lock className="w-4 h-4" />
              <span>Hosting DE</span>
            </div>
            <div className={styles["brand-trust-item"]}>
              <MapPin className="w-4 h-4" />
              <span>SSL/TLS</span>
            </div>
            <div className={styles["brand-trust-item"]}>
              <BadgeCheck className="w-4 h-4" />
              <span>SGB XI/MD geprüft</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel: Login Form (50%) */}
      <div className={styles["form-panel"]}>
        <div className={styles["form-container"]}>
          <div className={styles["form-header"]}>
            <h1 className={styles["form-title"]}>Anmelden</h1>
            <p className={styles["form-subtitle"]}>Willkommen zurück bei AIvio care</p>
          </div>

          {registered && (
            <div className={styles["alert-success"]} role="alert">
              Registrierung erfolgreich! Bitte melden Sie sich an.
            </div>
          )}

          {invited && (
            <div className={styles["alert-success"]} role="alert">
              Konto aktiviert! Bitte melden Sie sich mit Ihren neuen Zugangsdaten an.
            </div>
          )}

          {error && (
            <div className={styles["alert-error"]} role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles["auth-form"]}>
            <div className={styles["form-group"]}>
              <label htmlFor="identifier" className={styles["form-label"]}>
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
                className={styles["form-input"]}
                aria-describedby="identifier-hint"
              />
              {showCompositeHint && (
                <p id="identifier-hint" className={styles["form-hint"]}>
                  Format: Mandant:Mitarbeiter (z.B. <code>1:42</code>) oder E-Mail-Adresse
                </p>
              )}
            </div>

            <div className={styles["form-group"]}>
              <label htmlFor="password" className={styles["form-label"]}>
                Passwort
              </label>
              <div className={styles["password-input-wrapper"]}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={styles["form-input"]}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={styles["password-toggle"]}
                  aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              <div className={styles["form-footer"]}>
                <Link href="/reset-password" className={styles["forgot-password"]}>
                  Passwort vergessen?
                </Link>
              </div>
            </div>

            <button type="submit" disabled={loading} className={styles["btn-primary"]}>
              {loading ? "Anmeldung läuft…" : "Anmelden"}
            </button>

            {isWebAuthnAvailable && (
              <button
                type="button"
                className={styles["btn-secondary"]}
                onClick={() => {
                  // WebAuthn flow would go here
                }}
              >
                <Fingerprint className="w-5 h-5" />
                Mit Face ID / Fingerabdruck anmelden
              </button>
            )}
          </form>

          <div className={styles["register-row"]}>
            <span className={styles["register-text"]}>Noch kein Konto? </span>
            <Link href="/signup" className={styles["register-link"]}>
              Jetzt registrieren
            </Link>
          </div>

          <p className={styles["form-footer-text"]}>
            Aivio Health · DSGVO-konform · Daten in der EU
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black flex items-center justify-center">
          <div className="w-64 h-8 bg-white/10 rounded animate-pulse" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

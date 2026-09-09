"use client";

import { AtmenderRing } from "@/components/atoms/AtmenderRing/AtmenderRing";
import { Eye, EyeOff, Fingerprint, Shield, Lock, MapPin } from "@/components/icons/lucide-compat";
import { login } from "@/lib/api/auth";
import { getDefaultRouteForRole, setStoredUser } from "@/lib/auth";
import OAuthButtons from "./components/OAuthButtons";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, Suspense, useState, useEffect, useRef } from "react";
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
  const module = searchParams.get("module");
  const [identifier, setIdentifier] = useState(prefillEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isWebAuthnAvailable, setIsWebAuthnAvailable] = useState(false);
  const [locale, setLocale] = useState("de");
  const [touched, setTouched] = useState(false);
  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleFocus = (e: FocusEvent) => {
      const target = e.target as HTMLInputElement;
      if (target.name === "email" && identifierRef.current) {
        setIdentifier(target.value);
      }
      if (target.name === "password" && passwordRef.current) {
        setPassword(target.value);
      }
    };
    document.addEventListener("focus", handleFocus, true);
    return () => document.removeEventListener("focus", handleFocus, true);
  }, []);

  function validateIdentifier(): string | null {
    if (!identifier) return null;
    if (isEmail(identifier) || isCompositeId(identifier)) return null;
    return "Bitte geben Sie Ihre Benutzer-ID im Format Mandant:Mitarbeiter ein (z.B. 1:42) oder Ihre E-Mail-Adresse.";
  }

  const identifierError = touched ? validateIdentifier() : null;

  useEffect(() => {
    setIsWebAuthnAvailable(typeof window !== "undefined" && "PublicKeyCredential" in window);
    if (typeof document !== "undefined") {
      const cookieLocale = document.cookie
        .split(";")
        .find((c) => c.includes("locale="))
        ?.split("=")[1];
      if (cookieLocale) {
        setLocale(cookieLocale);
      }
    }
  }, []);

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

  async function handlePasskeyLogin() {
    setError(null);
    setLoading(true);

    try {
      // Step 1: Get authentication options from backend
      const optionsRes = await fetch("/api/v1/auth/webauthn/authentication-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (!optionsRes.ok) {
        const errorData = await optionsRes.json().catch(() => ({}));
        throw new Error(errorData.message || "WebAuthn options nicht verfügbar");
      }

      const options = await optionsRes.json();

      // Step 2: Start browser WebAuthn authentication
      const { startAuthentication } = await import("@simplewebauthn/browser");
      const credential = await startAuthentication({ optionsJSON: options });

      // Step 3: Verify the credential with backend
      const verifyRes = await fetch("/api/v1/auth/webauthn/verify-authentication", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(credential),
      });

      if (!verifyRes.ok) {
        const errorData = await verifyRes.json().catch(() => ({}));
        throw new Error(errorData.message || "Authentifizierung fehlgeschlagen");
      }

      const { token, refreshToken } = await verifyRes.json();

      // Step 4: Store tokens (same as password login)
      localStorage.setItem("auth-token", token);
      localStorage.setItem("refresh-token", refreshToken);

      // Step 5: Redirect to default route
      const returnTo = searchParams.get("returnTo");
      const destination = returnTo?.startsWith("/")
        ? returnTo
        : getDefaultRouteForRole("employee" as any);
      router.push(destination);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unbekannter Fehler";
      const name = err instanceof Error ? (err as DOMException).name : "";
      const isNotAllowed =
        name === "NotAllowedError" || message.toLowerCase().includes("not allowed");
      const isNoCredential =
        message.includes("not registered") ||
        message.includes("kein Passkey") ||
        message.includes("Credential not found") ||
        isNotAllowed;
      if (isNoCredential) {
        setError(
          "Kein Passkey auf diesem Gerät registriert. Bitte mit Passwort anmelden und Passkey im Profil einrichten."
        );
      } else if (
        message.includes("aborted") ||
        message.includes("abgebrochen") ||
        message.toLowerCase().includes("cancel")
      ) {
        setError("Anmeldung abgebrochen.");
      } else {
        setError(`Passkey-Anmeldung fehlgeschlagen: ${message}`);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`${styles["login-root"]} ${styles["login-page"]}`}>
      {/* Lang Switcher - Top Right */}
      <div className={styles["lang-switcher"]}>
        <button
          type="button"
          onClick={() => handleLangSwitch("de")}
          className={locale === "de" ? styles["lang-active"] : ""}
        >
          DE
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => handleLangSwitch("en")}
          className={locale === "en" ? styles["lang-active"] : ""}
        >
          EN
        </button>
      </div>

      {/* Aurora Background */}
      <div className={styles["aurora-bg"]} />
      <div className={styles["aurora-veil"]} />
      <div className={styles["aurora-grain"]} />

      {/* Hero Panel (Left) */}
      <div className={styles["hero-panel"]}>
        <div className={styles["content-wrapper"]}>
          {/* Hero Stack */}
          <div className={styles["hero-stack"]}>
            <div className={styles["brand-block"]}>
              {/* AtmenderRing */}
              <div className={styles["ring-host"]}>
                <AtmenderRing size="xl" darkCore />
              </div>

              {/* Wordmark - board PNG (black text) inverted to white via CSS */}
              <img
                src="/logo/orai-care-wordmark-board.png"
                alt="Orai care"
                className={styles["brand-wordmark"]}
              />

              {/* Tagline */}
              <p className={styles["brand-tagline"]}>AI-Native Cloud-Software</p>
            </div>

            {/* Trust Row - GRAAAAAA-6645 Fix 2: Only 3 items */}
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
        {/* Auth Card */}
        <div className={styles["auth-card-wrapper"]}>
          <div className={styles["auth-card"]}>
            <div className={styles["title"]}>Anmelden</div>

            {registered && (
              <div className={styles["alert-success"]} role="alert">
                Registrierung erfolgreich! Bitte melden Sie sich an.
              </div>
            )}

            {invited && (
              <div className={styles["alert-success"]} role="alert">
                Konto aktiviert! Bitte melden Sie sich mit den neuen Zugangsdaten an.
              </div>
            )}

            {error && (
              <div className={styles["alert-error"]} role="alert">
                {error}
              </div>
            )}

            <form className={styles["auth-form"]} onSubmit={handleSubmit} method="post">
              {/* Email/ID Field */}
              <div className={styles["field"]}>
                <div className={styles["field-label-row"]}>
                  <label className={styles["field-label"]} htmlFor="identifier">
                    E-Mail-Adresse
                  </label>
                </div>
                <div className={styles["input-wrap"]}>
                  <input
                    id="identifier"
                    ref={identifierRef}
                    name="email"
                    type="text"
                    autoComplete="email username"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    onBlur={() => setTouched(true)}
                    placeholder="anna.bachmann@pflegedienst.de"
                    inputMode={identifierIsComposite ? "numeric" : "text"}
                    aria-invalid={touched && identifierError ? "true" : undefined}
                    aria-describedby={touched && identifierError ? "identifier-error" : undefined}
                  />
                </div>
                {touched && identifierError && (
                  <span
                    id="identifier-error"
                    role="alert"
                    style={{ fontSize: "12px", color: "#dc2626" }}
                  >
                    {identifierError}
                  </span>
                )}
              </div>

              {/* Password Field */}
              <div className={styles["field"]}>
                <div className={styles["field-label-row"]}>
                  <label className={styles["field-label"]} htmlFor="password">
                    Passwort
                  </label>
                  <Link href="/reset-password" className={styles["field-link"]}>
                    vergessen?
                  </Link>
                </div>
                <div className={styles["input-wrap"]}>
                  <input
                    id="password"
                    ref={passwordRef}
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••"
                    aria-invalid={error ? "true" : undefined}
                    aria-describedby={error ? "password-error" : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={styles["iconbtn"]}
                    aria-label="Passwort anzeigen"
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>
              {error && (
                <span
                  id="password-error"
                  role="alert"
                  style={{ fontSize: "12px", color: "#dc2626" }}
                >
                  {error}
                </span>
              )}

              {/* Submit Button */}
              <button type="submit" disabled={loading} className={styles["btn-primary"]}>
                {loading ? "Anmeldung läuft…" : "Anmelden"}
                <span className={styles["arrow"]}>→</span>
              </button>

              {/* Divider */}
              <div className={styles["divider"]}>oder</div>

              {/* OAuth Provider Buttons */}
              <OAuthButtons mode="login" module={module} />

              {/* WebAuthn / Passkey Button */}
              {isWebAuthnAvailable && (
                <button
                  type="button"
                  className={styles["btn-secondary"]}
                  disabled={loading}
                  onClick={handlePasskeyLogin}
                  title="Mit Passkey / Face ID anmelden"
                  aria-label="Mit Passkey / Face ID anmelden"
                >
                  <Fingerprint />
                  Mit Passkey / Face ID anmelden
                </button>
              )}

              {/* Sign up link */}
              <div className={styles["signup-row"]}>
                Noch kein Konto? <Link href="/signup">Jetzt registrieren</Link>
              </div>
            </form>
          </div>
        </div>

        {/* Login Footer - at bottom of auth panel (GRAAAAAA-6589 Fix) */}
        <div className={styles["login-footer"]}>© 2026 Orai GmbH · Berlin · v1.4.2</div>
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

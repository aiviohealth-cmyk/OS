"use client";

import { setStoredTenant, setStoredUser } from "@/lib/auth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useEffect, useState } from "react";
import OAuthButtons from "../login/components/OAuthButtons";
import styles from "./signup-form.module.css";

const BUNDESLAENDER = [
  { value: "BW", label: "Baden-Württemberg" },
  { value: "BY", label: "Bayern" },
  { value: "BE", label: "Berlin" },
  { value: "BB", label: "Brandenburg" },
  { value: "HB", label: "Bremen" },
  { value: "HH", label: "Hamburg" },
  { value: "HE", label: "Hessen" },
  { value: "MV", label: "Mecklenburg-Vorpommern" },
  { value: "NI", label: "Niedersachsen" },
  { value: "NW", label: "Nordrhein-Westfalen" },
  { value: "RP", label: "Rheinland-Pfalz" },
  { value: "SL", label: "Saarland" },
  { value: "SN", label: "Sachsen" },
  { value: "ST", label: "Sachsen-Anhalt" },
  { value: "SH", label: "Schleswig-Holstein" },
  { value: "TH", label: "Thüringen" },
] as const;

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

type FieldErrors = Partial<Record<string, string>>;
type WizardStep = 1 | 2 | 3;

const STEP_TITLES: Record<WizardStep, string> = {
  1: "Pflegedienst anlegen",
  2: "Zugang einrichten",
  3: "Registrierung abgeschlossen",
};

function StepBar({ step }: { step: WizardStep }) {
  return (
    <div
      className={styles["step-bar"]}
      role="progressbar"
      tabIndex={0}
      aria-valuenow={step}
      aria-valuemin={1}
      aria-valuemax={3}
      aria-label={`Schritt ${step} von 3`}
    >
      {([1, 2, 3] as const).map((s) => (
        <div
          key={s}
          className={`${styles["step-item"]} ${s <= step ? styles["step-active"] : styles["step-inactive"]}`}
        />
      ))}
    </div>
  );
}

export default function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const uid = useId();
  const module = searchParams.get("module");

  const [step, setStep] = useState<WizardStep>(1);
  const [tenantName, setTenantName] = useState("");
  const [bundesland, setBundesland] = useState("");
  const [ikNummer, setIkNummer] = useState("");
  const [tenantSlug, setTenantSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [consent, setConsent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [globalError, setGlobalError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Prefill firstName/lastName/email from OAuth provider profile when returning
  // from the callback with pending_registration status.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const raw = localStorage.getItem("oauth-prefill");
    if (!raw) return;
    try {
      const profile = JSON.parse(raw) as {
        firstName?: string;
        lastName?: string;
        email?: string;
      };
      if (profile.firstName) setFirstName(profile.firstName);
      if (profile.lastName) setLastName(profile.lastName);
      if (profile.email) setEmail(profile.email);
      // Clean up so a normal page refresh does not re-apply stale data.
      localStorage.removeItem("oauth-prefill");
    } catch {
      // ignore malformed profile data
    }
  }, []);

  function handleTenantNameChange(value: string) {
    setTenantName(value);
    if (!slugEdited) {
      setTenantSlug(toSlug(value));
    }
  }

  function validateStep1(): FieldErrors {
    const errors: FieldErrors = {};
    if (!tenantName.trim()) errors.tenantName = "Pflegedienstname ist erforderlich";
    if (!bundesland) errors.bundesland = "Bundesland ist erforderlich";
    if (!tenantSlug.trim()) errors.tenantSlug = "Slug ist erforderlich";
    if (tenantSlug.trim() && !/^[a-z0-9-]+$/.test(tenantSlug))
      errors.tenantSlug = "Nur Kleinbuchstaben, Zahlen und Bindestriche erlaubt";
    return errors;
  }

  function validateStep2(): FieldErrors {
    const errors: FieldErrors = {};
    if (!firstName.trim()) errors.firstName = "Vorname ist erforderlich";
    if (!lastName.trim()) errors.lastName = "Nachname ist erforderlich";
    if (!email.trim()) errors.email = "E-Mail ist erforderlich";
    if (!password) errors.password = "Passwort ist erforderlich";
    if (password.length > 0 && password.length < 8) errors.password = "Mindestens 8 Zeichen";
    if (!consent) errors.consent = "Bitte stimmen Sie der Datenschutzerklärung zu";
    return errors;
  }

  function goToStep2() {
    const errors = validateStep1();
    setFieldErrors(errors);
    if (Object.keys(errors).length === 0) {
      setFieldErrors({});
      setStep(2);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setGlobalError("");

    const errors = validateStep2();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsLoading(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
      const body: Record<string, string | boolean> = {
        tenantName: tenantName.trim(),
        bundesland,
        tenantSlug: tenantSlug.trim(),
        email: email.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        consent: true,
      };
      if (ikNummer.trim()) body.ikNummer = ikNummer.trim();

      const res = await fetch(`${apiUrl}/api/v1/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const signupData = await res.json().catch(() => ({}));
        const tenantId: string = signupData.tenantId;

        localStorage.setItem("onboarding-tenant-name", tenantName.trim());

        const loginRes = await fetch(`${apiUrl}/api/v1/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: email.trim(), password, tenantId }),
        });

        if (loginRes.ok) {
          const { accessToken, refreshToken, user } = await loginRes.json();
          localStorage.setItem("auth-token", accessToken);
          localStorage.setItem("refresh-token", refreshToken);
          setStoredUser(user);
          setStoredTenant({
            tenantId: user.tenantId as string,
            tenantName: tenantName.trim(),
            bundesland,
            ikNummer: ikNummer.trim() || undefined,
          });
          document.cookie = `auth-token=${accessToken}; path=/; SameSite=Lax; max-age=900`;
          setStep(3);
        } else {
          router.push("/login?registered=1");
        }
        return;
      }

      const data = await res.json().catch(() => ({}));

      if (res.status === 409) {
        const msg: string = data.error ?? data.message ?? "";
        if (msg.toLowerCase().includes("slug")) {
          setFieldErrors({ tenantSlug: "Dieser Slug ist bereits vergeben" });
          setStep(1);
        } else if (msg.toLowerCase().includes("email") || msg.toLowerCase().includes("mail")) {
          setFieldErrors({
            email: "Diese E-Mail-Adresse ist bereits registriert",
          });
        } else {
          setGlobalError(msg || "Ein Konflikt ist aufgetreten");
        }
        return;
      }

      if (res.status === 422 && data.errors) {
        const mapped: FieldErrors = {};
        for (const err of data.errors as Array<{
          field?: string;
          message: string;
        }>) {
          if (err.field) mapped[err.field] = err.message;
        }
        setFieldErrors(mapped);
        return;
      }

      setGlobalError(data.error ?? data.message ?? "Registrierung fehlgeschlagen");
    } catch {
      setGlobalError("Verbindung zum Server fehlgeschlagen");
    } finally {
      setIsLoading(false);
    }
  }

  const inputClass = (field: string) =>
    `${styles["input"]} ${fieldErrors[field] ? styles["input-error"] : ""}`;

  const labelClass = styles["label"];
  const errorClass = styles["error"];

  return (
    <div className={styles["signup-form-wrapper"]}>
      <div className={`${styles["auth-card"]} ${styles["signup-card"]}`}>
        <div className={styles["card-header"]}>
          <div className={styles["title-row"]}>
            <h2 className={styles["card-title"]}>{STEP_TITLES[step as WizardStep]}</h2>
            {step < 3 && <span className={styles["step-counter"]}>{step}&thinsp;/&thinsp;3</span>}
          </div>
          {step < 3 && <StepBar step={step} />}
        </div>

        <div className={styles["card-content"]}>
          {globalError && (
            <div role="alert" className={styles["alert-error"]}>
              {globalError}
            </div>
          )}

          {step === 1 && (
            <div className={styles["step-content"]}>
              <div>
                <label htmlFor={`${uid}-tenantName`} className={labelClass}>
                  Pflegedienstname{" "}
                  <span aria-hidden="true" className={styles["required-star"]}>
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-tenantName`}
                  type="text"
                  autoComplete="organization"
                  value={tenantName}
                  onChange={(e) => handleTenantNameChange(e.target.value)}
                  placeholder="Pflegedienst Müller GmbH"
                  className={inputClass("tenantName")}
                  aria-describedby={fieldErrors.tenantName ? `${uid}-tenantName-err` : undefined}
                />
                {fieldErrors.tenantName && (
                  <p id={`${uid}-tenantName-err`} className={errorClass}>
                    {fieldErrors.tenantName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor={`${uid}-bundesland`} className={labelClass}>
                  Bundesland{" "}
                  <span aria-hidden="true" className={styles["required-star"]}>
                    *
                  </span>
                </label>
                <select
                  id={`${uid}-bundesland`}
                  value={bundesland}
                  onChange={(e) => setBundesland(e.target.value)}
                  className={`${inputClass("bundesland")} ${styles["select"]}`}
                  aria-describedby={fieldErrors.bundesland ? `${uid}-bundesland-err` : undefined}
                >
                  <option value="">Bitte wählen…</option>
                  {BUNDESLAENDER.map((bl) => (
                    <option key={bl.value} value={bl.value}>
                      {bl.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.bundesland && (
                  <p id={`${uid}-bundesland-err`} className={errorClass}>
                    {fieldErrors.bundesland}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor={`${uid}-tenantSlug`} className={labelClass}>
                  Organisations-Slug{" "}
                  <span aria-hidden="true" className={styles["required-star"]}>
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-tenantSlug`}
                  type="text"
                  value={tenantSlug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setTenantSlug(e.target.value);
                  }}
                  placeholder="pflegedienst-mueller"
                  className={inputClass("tenantSlug")}
                  aria-describedby={`${uid}-tenantSlug-hint${fieldErrors.tenantSlug ? ` ${uid}-tenantSlug-err` : ""}`}
                />
                <p id={`${uid}-tenantSlug-hint`} className={styles["hint"]}>
                  Wird automatisch aus dem Namen generiert · nur Kleinbuchstaben, Zahlen und
                  Bindestriche
                </p>
                {fieldErrors.tenantSlug && (
                  <p id={`${uid}-tenantSlug-err`} className={errorClass}>
                    {fieldErrors.tenantSlug}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor={`${uid}-ikNummer`} className={labelClass}>
                  IK-Nummer <span className={styles["optional"]}>(optional)</span>
                </label>
                <input
                  id={`${uid}-ikNummer`}
                  type="text"
                  value={ikNummer}
                  onChange={(e) => setIkNummer(e.target.value)}
                  placeholder="123456789"
                  className={inputClass("ikNummer")}
                />
              </div>

              <button type="button" onClick={goToStep2} className={styles["btn-primary"]}>
                Weiter
                <span className={styles["arrow"]}>→</span>
              </button>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit} noValidate className={styles["step-form"]}>
              <div>
                <label htmlFor={`${uid}-firstName`} className={labelClass}>
                  Vorname{" "}
                  <span aria-hidden="true" className={styles["required-star"]}>
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-firstName`}
                  type="text"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Maria"
                  className={inputClass("firstName")}
                  aria-describedby={fieldErrors.firstName ? `${uid}-firstName-err` : undefined}
                />
                {fieldErrors.firstName && (
                  <p id={`${uid}-firstName-err`} className={errorClass}>
                    {fieldErrors.firstName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor={`${uid}-lastName`} className={labelClass}>
                  Nachname{" "}
                  <span aria-hidden="true" className={styles["required-star"]}>
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-lastName`}
                  type="text"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Müller"
                  className={inputClass("lastName")}
                  aria-describedby={fieldErrors.lastName ? `${uid}-lastName-err` : undefined}
                />
                {fieldErrors.lastName && (
                  <p id={`${uid}-lastName-err`} className={errorClass}>
                    {fieldErrors.lastName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor={`${uid}-email`} className={labelClass}>
                  E-Mail{" "}
                  <span aria-hidden="true" className={styles["required-star"]}>
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-email`}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maria@pflegedienst-mueller.de"
                  className={inputClass("email")}
                  aria-describedby={fieldErrors.email ? `${uid}-email-err` : undefined}
                />
                {fieldErrors.email && (
                  <p id={`${uid}-email-err`} className={errorClass}>
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor={`${uid}-password`} className={labelClass}>
                  Passwort{" "}
                  <span aria-hidden="true" className={styles["required-star"]}>
                    *
                  </span>
                </label>
                <input
                  id={`${uid}-password`}
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mindestens 8 Zeichen"
                  className={inputClass("password")}
                  aria-describedby={fieldErrors.password ? `${uid}-password-err` : undefined}
                />
                {fieldErrors.password && (
                  <p id={`${uid}-password-err`} className={errorClass}>
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div>
                <label className={styles["checkbox-label"]}>
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className={styles["checkbox"]}
                    aria-describedby={fieldErrors.consent ? `${uid}-consent-err` : undefined}
                  />
                  <span className={styles["checkbox-text"]}>
                    Ich stimme der{" "}
                    <a
                      href="/datenschutz"
                      className={styles["link"]}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Datenschutzerklärung
                    </a>{" "}
                    zu und bestätige, dass meine Daten gemäß DSGVO verarbeitet werden.
                  </span>
                </label>
                {fieldErrors.consent && (
                  <p id={`${uid}-consent-err`} className={errorClass}>
                    {fieldErrors.consent}
                  </p>
                )}
              </div>

              <div className={styles["button-row"]}>
                <button
                  type="button"
                  onClick={() => {
                    setFieldErrors({});
                    setStep(1);
                  }}
                  className={styles["btn-secondary"]}
                >
                  Zurück
                </button>
                <button type="submit" disabled={isLoading} className={styles["btn-primary"]}>
                  {isLoading ? (
                    <span className={styles["btn-loading"]}>
                      <svg
                        className={styles["spinner"]}
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle
                          className={styles["spinner-track"]}
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className={styles["spinner-head"]}
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                        />
                      </svg>
                      Läuft…
                    </span>
                  ) : (
                    <>
                      Jetzt registrieren
                      <span className={styles["arrow"]}>→</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className={styles["step-success"]}>
              <div className={styles["success-icon"]}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </div>
              <p className={styles["success-text"]}>
                Ihr Pflegedienst wurde erfolgreich registriert. Klicken Sie auf{" "}
                <strong>Los geht&apos;s</strong>, um Ihr Konto einzurichten.
              </p>
              <button
                type="button"
                onClick={() => router.push("/onboarding")}
                className={styles["btn-primary"]}
              >
                Los geht&apos;s
                <span className={styles["arrow"]}>→</span>
              </button>
            </div>
          )}
        </div>

        {step < 3 && (
          <>
            <div className={styles["oauth-divider"]}>oder</div>
            <OAuthButtons mode="signup" module={module} />
          </>
        )}
      </div>

      <p className={styles["login-link"]}>
        Bereits registriert?{" "}
        <Link href="/login" className={styles["link"]}>
          Zum Login
        </Link>
      </p>
    </div>
  );
}

"use client";

import { useState, useId } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { setStoredUser, setStoredTenant } from "@/lib/auth";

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
      className="flex items-center gap-1.5"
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
          className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
            s <= step ? "bg-blue-600" : "bg-slate-200"
          }`}
        />
      ))}
    </div>
  );
}

export default function SignupForm() {
  const router = useRouter();
  const uid = useId();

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

  function handleTenantNameChange(value: string) {
    setTenantName(value);
    if (!slugEdited) {
      setTenantSlug(toSlug(value));
    }
  }

  function validateStep1(): FieldErrors {
    const errors: FieldErrors = {};
    if (!tenantName.trim())
      errors.tenantName = "Pflegedienstname ist erforderlich";
    if (!bundesland) errors.bundesland = "Bundesland ist erforderlich";
    if (!tenantSlug.trim()) errors.tenantSlug = "Slug ist erforderlich";
    if (tenantSlug.trim() && !/^[a-z0-9-]+$/.test(tenantSlug))
      errors.tenantSlug =
        "Nur Kleinbuchstaben, Zahlen und Bindestriche erlaubt";
    return errors;
  }

  function validateStep2(): FieldErrors {
    const errors: FieldErrors = {};
    if (!firstName.trim()) errors.firstName = "Vorname ist erforderlich";
    if (!lastName.trim()) errors.lastName = "Nachname ist erforderlich";
    if (!email.trim()) errors.email = "E-Mail ist erforderlich";
    if (!password) errors.password = "Passwort ist erforderlich";
    if (password.length > 0 && password.length < 8)
      errors.password = "Mindestens 8 Zeichen";
    if (!consent)
      errors.consent = "Bitte stimmen Sie der Datenschutzerklärung zu";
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
        } else if (
          msg.toLowerCase().includes("email") ||
          msg.toLowerCase().includes("mail")
        ) {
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

      setGlobalError(
        data.error ?? data.message ?? "Registrierung fehlgeschlagen",
      );
    } catch {
      setGlobalError("Verbindung zum Server fehlgeschlagen");
    } finally {
      setIsLoading(false);
    }
  }

  const inputClass = (field: string) =>
    `w-full px-3 py-3 text-sm rounded-lg border bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
      fieldErrors[field]
        ? "border-red-400 focus:ring-red-400"
        : "border-slate-300 focus:ring-blue-500"
    }`;

  const labelClass = "block text-sm font-medium text-slate-700 mb-1";
  const errorClass = "text-xs text-red-600 mt-1";

  return (
    <div className="w-full">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 pt-6 pb-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">
              {STEP_TITLES[step as WizardStep]}
            </h2>
            {step < 3 && (
              <span className="text-xs text-slate-400 tabular-nums font-medium">
                {step}&thinsp;/&thinsp;3
              </span>
            )}
          </div>
          <StepBar step={step} />
        </div>

        <div className="px-6 pb-6 space-y-4">
          {globalError && (
            <div
              role="alert"
              className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
            >
              {globalError}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label htmlFor={`${uid}-tenantName`} className={labelClass}>
                  Pflegedienstname{" "}
                  <span aria-hidden="true" className="text-red-500">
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
                  aria-describedby={
                    fieldErrors.tenantName ? `${uid}-tenantName-err` : undefined
                  }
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
                  <span aria-hidden="true" className="text-red-500">
                    *
                  </span>
                </label>
                <select
                  id={`${uid}-bundesland`}
                  value={bundesland}
                  onChange={(e) => setBundesland(e.target.value)}
                  className={`${inputClass("bundesland")} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")] bg-no-repeat bg-[right_12px_center]`}
                  aria-describedby={
                    fieldErrors.bundesland ? `${uid}-bundesland-err` : undefined
                  }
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
                  <span aria-hidden="true" className="text-red-500">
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
                <p
                  id={`${uid}-tenantSlug-hint`}
                  className="text-xs text-slate-500 mt-1"
                >
                  Wird automatisch aus dem Namen generiert · nur
                  Kleinbuchstaben, Zahlen und Bindestriche
                </p>
                {fieldErrors.tenantSlug && (
                  <p id={`${uid}-tenantSlug-err`} className={errorClass}>
                    {fieldErrors.tenantSlug}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor={`${uid}-ikNummer`} className={labelClass}>
                  IK-Nummer{" "}
                  <span className="text-slate-400 font-normal">(optional)</span>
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

              <button
                type="button"
                onClick={goToStep2}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg py-2.5 transition-colors"
              >
                Weiter
              </button>
            </div>
          )}

          {step === 2 && (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor={`${uid}-firstName`} className={labelClass}>
                  Vorname{" "}
                  <span aria-hidden="true" className="text-red-500">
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
                  aria-describedby={
                    fieldErrors.firstName ? `${uid}-firstName-err` : undefined
                  }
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
                  <span aria-hidden="true" className="text-red-500">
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
                  aria-describedby={
                    fieldErrors.lastName ? `${uid}-lastName-err` : undefined
                  }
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
                  <span aria-hidden="true" className="text-red-500">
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
                  aria-describedby={
                    fieldErrors.email ? `${uid}-email-err` : undefined
                  }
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
                  <span aria-hidden="true" className="text-red-500">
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
                  aria-describedby={
                    fieldErrors.password ? `${uid}-password-err` : undefined
                  }
                />
                {fieldErrors.password && (
                  <p id={`${uid}-password-err`} className={errorClass}>
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div>
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    aria-describedby={
                      fieldErrors.consent ? `${uid}-consent-err` : undefined
                    }
                  />
                  <span className="text-sm text-slate-600">
                    Ich stimme der{" "}
                    <a
                      href="/datenschutz"
                      className="text-blue-600 hover:underline"
                      target="_blank"
                      rel="noreferrer"
                    >
                      Datenschutzerklärung
                    </a>{" "}
                    zu und bestätige, dass meine Daten gemäß DSGVO verarbeitet
                    werden.
                  </span>
                </label>
                {fieldErrors.consent && (
                  <p id={`${uid}-consent-err`} className={errorClass}>
                    {fieldErrors.consent}
                  </p>
                )}
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setFieldErrors({});
                    setStep(1);
                  }}
                  className="flex-1 border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-sm rounded-lg py-2.5 transition-colors"
                >
                  Zurück
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm rounded-lg py-2.5 transition-colors"
                >
                  {isLoading ? (
                    <span className="inline-flex items-center gap-2">
                      <svg
                        className="h-4 w-4 animate-spin"
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                        />
                      </svg>
                      Läuft…
                    </span>
                  ) : (
                    "Jetzt registrieren"
                  )}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <div className="flex flex-col items-center gap-4 py-2">
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-6 w-6 text-green-600"
                  aria-hidden="true"
                >
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </div>
              <p className="text-sm text-slate-600 text-center">
                Ihr Pflegedienst wurde erfolgreich registriert. Klicken Sie auf{" "}
                <strong>Los geht&apos;s</strong>, um Ihr Konto einzurichten.
              </p>
              <button
                type="button"
                onClick={() => router.push("/onboarding")}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium text-sm rounded-lg py-2.5 transition-colors"
              >
                Los geht&apos;s
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-sm text-slate-500 mt-6">
        Bereits registriert?{" "}
        <Link
          href="/login"
          className="text-blue-600 hover:underline font-medium"
        >
          Zum Login
        </Link>
      </p>
    </div>
  );
}

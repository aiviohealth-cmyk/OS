"use client";

import { useState, useId, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getStoredUser, getStoredTenant, setStoredTenant } from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.aivio.health";

type Step = 0 | 1 | 2;

const STEP_LABELS = ["Pflegedienst", "Ersten Mitarbeiter einladen", "Fertig"];

const ROLE_OPTIONS = [
  { value: "coordinator", label: "Pflegedienstleitung / Koordination" },
  { value: "caregiver", label: "Pflegekraft" },
  { value: "billing", label: "Abrechnung" },
  { value: "readonly", label: "Lesezugriff" },
];

function StepIndicator({ current }: { current: Step }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-8">
      {STEP_LABELS.map((label, i) => (
        <div key={label} className="flex items-center gap-2">
          <div className="flex flex-col items-center">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-colors ${
                i < current
                  ? "bg-blue-600 border-blue-600 text-white"
                  : i === current
                    ? "bg-white border-blue-600 text-blue-600"
                    : "bg-white border-slate-300 text-slate-400"
              }`}
            >
              {i < current ? (
                <svg
                  className="w-4 h-4"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                i + 1
              )}
            </div>
            <span
              className={`text-xs mt-1 whitespace-nowrap ${
                i === current ? "text-blue-600 font-medium" : "text-slate-400"
              }`}
            >
              {label}
            </span>
          </div>
          {i < STEP_LABELS.length - 1 && (
            <div
              className={`w-12 h-0.5 mb-4 transition-colors ${
                i < current ? "bg-blue-600" : "bg-slate-200"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

const BUNDESLAENDER_MAP: Record<string, string> = {
  BW: "Baden-Württemberg",
  BY: "Bayern",
  BE: "Berlin",
  BB: "Brandenburg",
  HB: "Bremen",
  HH: "Hamburg",
  HE: "Hessen",
  MV: "Mecklenburg-Vorpommern",
  NI: "Niedersachsen",
  NW: "Nordrhein-Westfalen",
  RP: "Rheinland-Pfalz",
  SL: "Saarland",
  SN: "Sachsen",
  ST: "Sachsen-Anhalt",
  SH: "Schleswig-Holstein",
  TH: "Thüringen",
};

const BUNDESLAENDER_OPTIONS = Object.entries(BUNDESLAENDER_MAP).map(
  ([value, label]) => ({
    value,
    label,
  }),
);

interface Step1ReviewProps {
  onTenantNameChange: (name: string) => void;
}

function Step1Review({ onTenantNameChange }: Step1ReviewProps) {
  const uid = useId();
  const tenant = getStoredTenant();
  const user = getStoredUser();

  const [editing, setEditing] = useState(false);
  const [bundesland, setBundesland] = useState(tenant?.bundesland ?? "");
  const [ikNummer, setIkNummer] = useState(tenant?.ikNummer ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveHint, setSaveHint] = useState("");
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    if (!tenant) return;
    setIsSaving(true);
    setSaveError("");
    setSaveHint("");
    setSaved(false);

    try {
      const token = localStorage.getItem("auth-token");
      const res = await fetch(`${API_URL}/api/v1/tenants/${tenant.tenantId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bundesland: bundesland || undefined,
          ikNummer: ikNummer.trim() || undefined,
        }),
      });

      if (res.ok || res.status === 204) {
        const updated = {
          ...tenant,
          bundesland,
          ikNummer: ikNummer.trim() || undefined,
        };
        setStoredTenant(updated);
        onTenantNameChange(updated.tenantName);
        setEditing(false);
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else if (
        res.status === 404 ||
        res.status === 405 ||
        res.status === 501
      ) {
        // Endpoint not yet available — persist locally and show a hint
        const updated = {
          ...tenant,
          bundesland,
          ikNummer: ikNummer.trim() || undefined,
        };
        setStoredTenant(updated);
        onTenantNameChange(updated.tenantName);
        setEditing(false);
        setSaveHint(
          "Änderungen lokal gespeichert. Um Daten dauerhaft zu aktualisieren, wenden Sie sich an den Support.",
        );
      } else {
        const data = await res.json().catch(() => ({}));
        setSaveError(
          data?.error ?? "Speichern fehlgeschlagen. Bitte erneut versuchen.",
        );
      }
    } catch {
      setSaveError("Verbindungsfehler. Bitte erneut versuchen.");
    } finally {
      setIsSaving(false);
    }
  }

  function handleCancel() {
    setBundesland(tenant?.bundesland ?? "");
    setIkNummer(tenant?.ikNummer ?? "");
    setSaveError("");
    setEditing(false);
  }

  const displayBundesland = BUNDESLAENDER_MAP[bundesland] ?? bundesland;

  return (
    <div className="space-y-4">
      {/* Welcome header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-1">
          {tenant?.tenantName
            ? tenant.tenantName
            : "Willkommen bei Aivio Health!"}
        </h2>
        <p className="text-sm text-slate-500">
          Ihre Praxis wurde erfolgreich eingerichtet. Überprüfen Sie kurz Ihre
          Daten.
        </p>
      </div>

      {/* Tenant data card */}
      <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
        {/* Tenant name row (read-only, always prominent) */}
        {tenant?.tenantName && (
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-4">
            <span className="text-sm text-slate-500 flex-shrink-0">
              Pflegedienstname
            </span>
            <span className="text-sm font-semibold text-slate-900 text-right truncate">
              {tenant.tenantName}
            </span>
          </div>
        )}

        {/* Bundesland row */}
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-4">
          <span className="text-sm text-slate-500 flex-shrink-0">
            Bundesland
          </span>
          {editing ? (
            <select
              id={`${uid}-bundesland`}
              value={bundesland}
              onChange={(e) => setBundesland(e.target.value)}
              className="text-sm border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[160px]"
              aria-label="Bundesland ändern"
            >
              {BUNDESLAENDER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-sm font-medium text-slate-800">
              {displayBundesland || (
                <span className="text-slate-400 italic">Nicht angegeben</span>
              )}
            </span>
          )}
        </div>

        {/* IK-Nummer row */}
        <div className="px-4 py-3 flex items-center justify-between gap-4">
          <span className="text-sm text-slate-500 flex-shrink-0">
            IK-Nummer
          </span>
          {editing ? (
            <input
              id={`${uid}-ikNummer`}
              type="text"
              value={ikNummer}
              onChange={(e) => setIkNummer(e.target.value)}
              placeholder="123456789 (optional)"
              className="text-sm border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[160px] text-right"
              aria-label="IK-Nummer"
              maxLength={15}
            />
          ) : (
            <span className="text-sm font-medium text-slate-800">
              {tenant?.ikNummer || (
                <span className="text-slate-400 italic text-xs">
                  Noch nicht hinterlegt
                </span>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Edit / Save / Cancel buttons */}
      {!editing ? (
        <button
          type="button"
          onClick={() => {
            setEditing(true);
            setSaveHint("");
          }}
          className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-medium transition-colors"
          aria-label="Bundesland oder IK-Nummer bearbeiten"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
            />
          </svg>
          Bundesland oder IK-Nummer korrigieren
        </button>
      ) : (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 min-h-[40px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {isSaving ? "Speichert…" : "Speichern"}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            disabled={isSaving}
            className="flex-1 min-h-[40px] bg-white text-slate-600 rounded-lg text-sm font-medium border border-slate-200 hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            Abbrechen
          </button>
        </div>
      )}

      {saveError && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          {saveError}
        </div>
      )}

      {saveHint && (
        <div
          // biome-ignore lint/a11y/useSemanticElements: status div used for live region
          role="status"
          className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-700"
        >
          {saveHint}
        </div>
      )}

      {saved && (
        <div
          // biome-ignore lint/a11y/useSemanticElements: status div used for live region
          role="status"
          className="rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700"
        >
          Änderungen gespeichert.
        </div>
      )}

      {/* Admin info */}
      {user && (
        <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3">
          <p className="text-xs text-blue-700">
            <span className="font-semibold">Administrator:</span>{" "}
            {user.firstName} {user.lastName} · {user.email}
          </p>
        </div>
      )}
    </div>
  );
}

interface MagicLinkDisplayProps {
  invitedName: string;
  invitedEmail: string;
  inviteLink: string;
  onInviteAnother: () => void;
  onContinue: () => void;
}

function MagicLinkDisplay({
  invitedName,
  invitedEmail,
  inviteLink,
  onInviteAnother,
  onContinue,
}: MagicLinkDisplayProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback: select the text in the input
      const el = document.getElementById(
        "invite-link-input",
      ) as HTMLInputElement | null;
      el?.select();
    }
  }

  return (
    <div className="space-y-4">
      <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <svg
          className="w-6 h-6 text-green-600"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
            clipRule="evenodd"
          />
        </svg>
      </div>

      <div className="text-center">
        <h2 className="text-base font-semibold text-slate-800">
          Einladungslink für {invitedName}
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Sende diesen Link an <strong>{invitedEmail}</strong>. E-Mail-Versand
          wird in Kürze automatisch aktiviert.
        </p>
      </div>

      <div className="space-y-2">
        <input
          id="invite-link-input"
          type="text"
          readOnly
          value={inviteLink}
          className="w-full px-3 py-2.5 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label="Einladungslink"
          onClick={(e) => (e.target as HTMLInputElement).select()}
        />
        <button
          type="button"
          onClick={handleCopy}
          className={`w-full min-h-[44px] rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
            copied
              ? "bg-green-600 text-white focus-visible:ring-green-500"
              : "bg-blue-600 text-white hover:bg-blue-700 active:bg-blue-800 focus-visible:ring-blue-500"
          }`}
        >
          {copied ? "Link kopiert ✓" : "Link kopieren"}
        </button>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-700">
        <strong>Hinweis:</strong> E-Mail-Versand ist noch nicht aktiv (DNS
        ausstehend). Bitte teile den Link manuell.
      </div>

      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          onClick={onInviteAnother}
          className="w-full min-h-[48px] bg-white text-blue-600 rounded-lg text-sm font-medium border border-blue-200 hover:bg-blue-50 active:bg-blue-100 transition-colors"
        >
          Weitere einladen
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="w-full min-h-[48px] bg-slate-100 text-slate-700 rounded-lg text-sm font-medium hover:bg-slate-200 active:bg-slate-300 transition-colors"
        >
          Weiter →
        </button>
      </div>
    </div>
  );
}

interface Step2Props {
  onDone: () => void;
  onSkip: () => void;
}

function Step2Invite({ onDone, onSkip }: Step2Props) {
  const uid = useId();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("caregiver");
  const [errors, setErrors] = useState<{
    firstName?: string;
    lastName?: string;
    email?: string;
    api?: string;
  }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [inviteResult, setInviteResult] = useState<{
    name: string;
    email: string;
    link: string;
  } | null>(null);

  const inputClass = (field: keyof typeof errors) =>
    `w-full px-3 py-3 text-sm rounded-lg border bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
      errors[field]
        ? "border-red-400 focus:ring-red-400"
        : "border-slate-300 focus:ring-blue-500"
    }`;

  function validate() {
    const next: typeof errors = {};
    if (!firstName.trim()) next.firstName = "Vorname ist erforderlich";
    if (!lastName.trim()) next.lastName = "Nachname ist erforderlich";
    if (!email.trim()) {
      next.email = "E-Mail ist erforderlich";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Ungültiges E-Mail-Format";
    }
    return next;
  }

  async function handleInvite() {
    const validation = validate();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }
    setErrors({});
    setIsLoading(true);
    try {
      const token = localStorage.getItem("auth-token");
      const res = await fetch(`${API_URL}/api/v1/auth/invite`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          role,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok || res.status === 201) {
        const inviteToken = data.inviteToken as string;
        const inviteLink = `${APP_URL}/invite/accept?token=${inviteToken}&email=${encodeURIComponent(email.trim())}`;
        setInviteResult({
          name: `${firstName.trim()} ${lastName.trim()}`,
          email: email.trim(),
          link: inviteLink,
        });
        return;
      }

      if (res.status === 409) {
        setErrors({
          email:
            "Diese E-Mail-Adresse ist in Ihrer Organisation bereits vorhanden.",
        });
      } else if (res.status === 403) {
        setErrors({
          api: "Sie haben keine Berechtigung, Mitarbeitende einzuladen.",
        });
      } else {
        setErrors({
          api:
            data.error ?? "Einladung fehlgeschlagen. Bitte erneut versuchen.",
        });
      }
    } catch {
      setErrors({ api: "Verbindungsfehler. Bitte erneut versuchen." });
    } finally {
      setIsLoading(false);
    }
  }

  function handleInviteAnother() {
    setFirstName("");
    setLastName("");
    setEmail("");
    setRole("caregiver");
    setErrors({});
    setInviteResult(null);
  }

  if (inviteResult) {
    return (
      <MagicLinkDisplay
        invitedName={inviteResult.name}
        invitedEmail={inviteResult.email}
        inviteLink={inviteResult.link}
        onInviteAnother={handleInviteAnother}
        onContinue={onDone}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-1">
          Ersten Mitarbeiter einladen
        </h2>
        <p className="text-sm text-slate-500">
          Laden Sie Ihr erstes Teammitglied ein. Sie können jederzeit weitere
          unter <strong>Mitarbeitende</strong> einladen.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor={`${uid}-firstName`}
            className="block text-sm font-medium text-slate-700 mb-1"
          >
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
            onChange={(e) => {
              setFirstName(e.target.value);
              setErrors((p: typeof errors) => ({ ...p, firstName: undefined }));
            }}
            placeholder="Anna"
            className={inputClass("firstName")}
            aria-describedby={
              errors.firstName ? `${uid}-firstName-err` : undefined
            }
          />
          {errors.firstName && (
            <p
              id={`${uid}-firstName-err`}
              role="alert"
              className="mt-1 text-xs text-red-600"
            >
              {errors.firstName}
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor={`${uid}-lastName`}
            className="block text-sm font-medium text-slate-700 mb-1"
          >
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
            onChange={(e) => {
              setLastName(e.target.value);
              setErrors((p: typeof errors) => ({ ...p, lastName: undefined }));
            }}
            placeholder="Schmidt"
            className={inputClass("lastName")}
            aria-describedby={
              errors.lastName ? `${uid}-lastName-err` : undefined
            }
          />
          {errors.lastName && (
            <p
              id={`${uid}-lastName-err`}
              role="alert"
              className="mt-1 text-xs text-red-600"
            >
              {errors.lastName}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor={`${uid}-email`}
          className="block text-sm font-medium text-slate-700 mb-1"
        >
          E-Mail-Adresse{" "}
          <span aria-hidden="true" className="text-red-500">
            *
          </span>
        </label>
        <input
          id={`${uid}-email`}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setErrors((p: typeof errors) => ({ ...p, email: undefined }));
          }}
          placeholder="anna.schmidt@pflegedienst.de"
          className={inputClass("email")}
          aria-describedby={errors.email ? `${uid}-email-err` : undefined}
        />
        {errors.email && (
          <p
            id={`${uid}-email-err`}
            role="alert"
            className="mt-1 text-xs text-red-600"
          >
            {errors.email}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor={`${uid}-role`}
          className="block text-sm font-medium text-slate-700 mb-1"
        >
          Rolle
        </label>
        <select
          id={`${uid}-role`}
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className={`${inputClass("api")} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")] bg-no-repeat bg-[right_12px_center]`}
        >
          {ROLE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {errors.api && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          {errors.api}
        </div>
      )}

      <div className="flex flex-col gap-2 pt-2">
        <button
          type="button"
          onClick={handleInvite}
          disabled={isLoading}
          className="w-full min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          {isLoading ? "Einladung läuft…" : "Einladungslink erstellen"}
        </button>
        <button
          type="button"
          onClick={onSkip}
          disabled={isLoading}
          className="w-full min-h-[48px] bg-white text-slate-600 rounded-lg text-sm font-medium border border-slate-200 hover:bg-slate-50 active:bg-slate-100 disabled:opacity-50 transition-colors"
        >
          Jetzt überspringen
        </button>
      </div>
    </div>
  );
}

const GUIDANCE_CARDS = [
  {
    href: "/touren",
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
        />
      </svg>
    ),
    title: "Touren planen",
    description: "Planen Sie Ihre ersten Pflegetouren",
    color: "bg-blue-50 text-blue-600 border-blue-100",
  },
  {
    href: "/patienten",
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
        />
      </svg>
    ),
    title: "Patienten anlegen",
    description: "Fügen Sie Ihre Patienten hinzu",
    color: "bg-purple-50 text-purple-600 border-purple-100",
  },
  {
    href: "/mitarbeitende",
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
        />
      </svg>
    ),
    title: "Team vervollständigen",
    description: "Laden Sie weitere Mitarbeiter ein",
    color: "bg-emerald-50 text-emerald-600 border-emerald-100",
  },
];

interface Step3DoneProps {
  tenantName: string;
}

function Step3Done({ tenantName }: Step3DoneProps) {
  const router = useRouter();

  function handleToDashboard() {
    router.push("/dashboard");
  }

  return (
    <>
      <style>{`
        @keyframes confetti-fall {
          0%   { transform: translateY(0) rotate(0deg) scale(1); opacity: 1; }
          100% { transform: translateY(-60px) rotate(720deg) scale(0); opacity: 0; }
        }
        @keyframes checkmark-pop {
          0%   { transform: scale(0.5); opacity: 0; }
          60%  { transform: scale(1.15); }
          100% { transform: scale(1); opacity: 1; }
        }
        .confetti-particle {
          position: absolute;
          width: 8px;
          height: 8px;
          border-radius: 2px;
          animation: confetti-fall 0.9s ease-out forwards;
        }
        .checkmark-pop {
          animation: checkmark-pop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
      `}</style>

      <div className="space-y-6 text-center">
        {/* Animated checkmark with confetti */}
        <div className="relative flex items-center justify-center h-24">
          {[
            { color: "#3b82f6", angle: 0 },
            { color: "#10b981", angle: 40 },
            { color: "#f59e0b", angle: 80 },
            { color: "#8b5cf6", angle: 120 },
            { color: "#ef4444", angle: 160 },
            { color: "#06b6d4", angle: 200 },
            { color: "#3b82f6", angle: 240 },
            { color: "#f59e0b", angle: 280 },
            { color: "#10b981", angle: 320 },
          ].map((p, i) => (
            <span
              key={`${p.color}-${p.angle}`}
              className="confetti-particle"
              style={{
                backgroundColor: p.color,
                left: `calc(50% + ${Math.cos((p.angle * Math.PI) / 180) * 32}px)`,
                top: `calc(50% + ${Math.sin((p.angle * Math.PI) / 180) * 32}px)`,
                animationDelay: `${i * 0.06}s`,
              }}
            />
          ))}
          <div className="checkmark-pop w-20 h-20 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
            <svg
              className="w-10 h-10 text-white"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          </div>
        </div>

        {/* Heading */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-1">
            Willkommen bei Aivio!
          </h2>
          <p className="text-base font-medium text-slate-700 mb-1">
            Ihr Pflegedienst ist eingerichtet.
          </p>
          {tenantName && (
            <p className="text-sm text-green-700 font-semibold">
              {tenantName} ist jetzt aktiv.
            </p>
          )}
        </div>

        {/* Was jetzt? guidance cards */}
        <div className="text-left">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Was jetzt?
          </p>
          <div className="space-y-3">
            {GUIDANCE_CARDS.map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className={`flex items-center gap-4 p-4 rounded-xl border transition-colors hover:brightness-95 active:brightness-90 ${card.color}`}
              >
                <div className="flex-shrink-0">{card.icon}</div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {card.title}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {card.description}
                  </p>
                </div>
                <svg
                  className="w-4 h-4 text-slate-400 ml-auto flex-shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </Link>
            ))}
          </div>
        </div>

        {/* CTAs */}
        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={handleToDashboard}
            className="w-full min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            Zum Dashboard →
          </button>
          <button
            type="button"
            onClick={handleToDashboard}
            className="w-full text-sm text-slate-500 hover:text-slate-700 py-2 transition-colors underline underline-offset-2"
          >
            Rundgang überspringen
          </button>
        </div>
      </div>
    </>
  );
}

export default function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(0);
  const [tenantName, setTenantName] = useState("");

  useEffect(() => {
    if (localStorage.getItem("onboarding_completed") === "true") {
      router.replace("/dashboard");
      return;
    }
    // Prefer structured tenant data; fall back to legacy key
    const tenant = getStoredTenant();
    if (tenant?.tenantName) {
      setTenantName(tenant.tenantName);
    } else {
      const legacy = localStorage.getItem("onboarding-tenant-name");
      if (legacy) setTenantName(legacy);
    }
  }, [router]);

  function advanceToSuccess() {
    localStorage.setItem("onboarding_completed", "true");
    setStep(2);
  }

  return (
    <div className="w-full max-w-lg">
      <div className="text-center mb-2">
        <h1 className="text-xl font-bold text-slate-900">Aivio Health</h1>
        <p className="text-slate-500 text-sm mt-0.5">Schnelleinrichtung</p>
      </div>

      <StepIndicator current={step} />

      <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8">
        {step === 0 && (
          <>
            <Step1Review onTenantNameChange={setTenantName} />
            <div className="mt-6">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="w-full min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                Alles korrekt, weiter →
              </button>
            </div>
          </>
        )}

        {step === 1 && (
          <Step2Invite onDone={advanceToSuccess} onSkip={advanceToSuccess} />
        )}

        {step === 2 && <Step3Done tenantName={tenantName} />}
      </div>

      <p className="text-center text-xs text-slate-400 mt-6">
        Aivio Health · DSGVO-konform · Daten in der EU
      </p>
    </div>
  );
}

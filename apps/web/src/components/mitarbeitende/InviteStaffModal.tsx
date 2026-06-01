"use client";

import { useCallback, useId, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

const ROLE_OPTIONS = [
  { value: "caregiver", label: "Pflegekraft" },
  { value: "coordinator", label: "Pflegedienstleitung / Koordination" },
  { value: "billing", label: "Abrechnung" },
  { value: "admin", label: "Administration" },
  { value: "readonly", label: "Lesezugriff" },
];

interface Props {
  onClose: () => void;
  onInvited: (email: string) => void;
}

export default function InviteStaffModal({ onClose, onInvited }: Props) {
  const uid = useId();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("caregiver");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);

  const handleCopyLink = useCallback(async () => {
    if (!inviteLink) return;
    await navigator.clipboard.writeText(inviteLink);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  }, [inviteLink]);

  const inputClass = (hasError: boolean) =>
    `w-full px-3 py-3 text-sm rounded-lg border bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
      hasError ? "border-red-400 focus:ring-red-400" : "border-gray-300 focus:ring-brand-ink"
    }`;

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("E-Mail ist erforderlich");
      return;
    }
    if (!firstName.trim() || !lastName.trim()) {
      setError("Vor- und Nachname sind erforderlich");
      return;
    }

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
          email: email.trim(),
          role,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (data.inviteToken) {
          const origin = typeof window !== "undefined" ? window.location.origin : "";
          setInviteLink(`${origin}/invite/accept?token=${data.inviteToken}`);
        }
        setSuccess(true);
        onInvited(email.trim());
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        setError("Diese E-Mail-Adresse ist in Ihrer Organisation bereits vorhanden.");
      } else if (res.status === 403) {
        setError("Sie haben keine Berechtigung, Mitarbeitende einzuladen.");
      } else {
        setError(data.error ?? "Einladung fehlgeschlagen. Bitte erneut versuchen.");
      }
    } catch {
      setError("Verbindungsfehler. Bitte erneut versuchen.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      // biome-ignore lint/a11y/useSemanticElements: overlay div for full-screen modal positioning
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${uid}-title`}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="relative w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-2xl shadow-xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between">
          <h2 id={`${uid}-title`} className="text-lg font-semibold text-gray-800">
            Mitarbeitende einladen
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Schließen"
          >
            <svg className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {success ? (
          <div className="space-y-4 py-2 text-center">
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
            <div>
              <p className="font-medium text-gray-800">Einladung erstellt</p>
              <p className="text-sm text-gray-500 mt-1">
                <strong>{email}</strong> wurde als{" "}
                {ROLE_OPTIONS.find((r) => r.value === role)?.label ?? role} angelegt.
              </p>
            </div>

            {inviteLink ? (
              <div className="bg-brand-mist border border-gray-200 rounded-lg p-3 text-left space-y-2">
                <p className="text-xs font-semibold text-brand-ink uppercase tracking-wide">
                  Einladungslink
                </p>
                <p className="text-xs text-gray-600">
                  E-Mail-Versand steht noch aus. Teilen Sie diesen Link direkt mit der Person:
                </p>
                <div className="flex items-center gap-2">
                  <input
                    readOnly
                    value={inviteLink}
                    className="flex-1 min-w-0 text-xs bg-white border border-gray-300 rounded px-2 py-1.5 text-gray-700 select-all focus:outline-none focus:ring-1 focus:ring-brand-ink"
                    onFocus={(e) => e.target.select()}
                    aria-label="Einladungslink"
                  />
                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="flex-shrink-0 px-3 py-1.5 bg-brand-ink text-white text-xs font-medium rounded hover:bg-brand-slate transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink"
                    aria-label="Link kopieren"
                  >
                    {linkCopied ? "Kopiert!" : "Kopieren"}
                  </button>
                </div>
                <p className="text-xs text-gray-500">Der Link ist 7 Tage gültig.</p>
              </div>
            ) : (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-700 text-left">
                <strong>Hinweis:</strong> Die Einladungsmail wird zugestellt, sobald der
                E-Mail-Dienst konfiguriert ist.
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] bg-brand-ink text-white rounded-lg text-sm font-medium hover:bg-brand-slate transition-colors"
            >
              Fertig
            </button>
          </div>
        ) : (
          <form onSubmit={handleInvite} noValidate className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor={`${uid}-firstName`}
                  className="block text-sm font-medium text-gray-700 mb-1"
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
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Anna"
                  className={inputClass(false)}
                />
              </div>
              <div>
                <label
                  htmlFor={`${uid}-lastName`}
                  className="block text-sm font-medium text-gray-700 mb-1"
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
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Schmidt"
                  className={inputClass(false)}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={`${uid}-email`}
                className="block text-sm font-medium text-gray-700 mb-1"
              >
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
                placeholder="anna.schmidt@pflegedienst.de"
                className={inputClass(false)}
              />
            </div>

            <div>
              <label
                htmlFor={`${uid}-role`}
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Rolle
              </label>
              <select
                id={`${uid}-role`}
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className={`${inputClass(false)} appearance-none bg-[url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")] bg-no-repeat bg-[right_12px_center]`}
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className="flex-1 min-h-[48px] bg-white text-gray-600 rounded-lg text-sm font-medium border border-gray-200 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 min-h-[48px] bg-brand-ink text-white rounded-lg text-sm font-medium hover:bg-brand-slate active:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2"
              >
                {isLoading ? "Einladung läuft…" : "Einladen"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

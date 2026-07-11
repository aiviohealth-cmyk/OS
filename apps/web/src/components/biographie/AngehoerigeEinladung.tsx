"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { useToast } from "@/components/ui/Toaster";
import { useState } from "react";

type ContactRole = "family" | "tandem-care" | "legal-guardian";

interface AngehoerigeEinladungProps {
  patientId: string;
  onClose: () => void;
}

export function AngehoerigeEinladung({ patientId, onClose }: AngehoerigeEinladungProps) {
  const [email, setEmail] = useState("");
  const [consentDate, setConsentDate] = useState("");
  const [consentDateValue, setConsentDateValue] = useState<Date | null>(null);
  const [role, setRole] = useState<ContactRole>("family");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const handleSave = async () => {
    if (!email.trim() || !consentDate) {
      setError("Bitte E-Mail und Consent-Datum ausfüllen");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const response = await fetch(`/api/v1/clients/${patientId}/biography/angehoerige-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          consentDate,
          role,
        }),
      });

      if (response.ok) {
        toast.success("Einladung gesendet");
        onClose();
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Einladung nicht möglich");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Einladung nicht möglich");
      toast.error("Einladung nicht möglich");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <BackdropOverlay onClick={onClose} />
      <div className="relative z-10 bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Angehörige einladen</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            aria-label="Schließen"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="mb-6">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Zugriffsumfang</h4>
          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-3">
              <CheckCircleIcon className="w-5 h-5 text-green-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-900">Biographie-Zugriff</p>
                <p className="text-xs text-gray-500">Lesen und Bearbeiten der Biographie</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <XCircleIcon className="w-5 h-5 text-red-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-900">Kein Pflege-Zugriff</p>
                <p className="text-xs text-gray-500">Keine Einsicht in Pflegedokumentation</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <XCircleIcon className="w-5 h-5 text-red-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-900">Kein Medikations-Zugriff</p>
                <p className="text-xs text-gray-500">Keine Einsicht in Medikationspläne</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <XCircleIcon className="w-5 h-5 text-red-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-gray-900">Kein Finanz-Zugriff</p>
                <p className="text-xs text-gray-500">Keine Einsicht in Abrechnungsdaten</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mb-4">
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
            E-Mail-Adresse
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] text-sm"
            placeholder="angehoeriger@example.com"
          />
        </div>

        <div className="mb-4">
          <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-2">
            Rolle
          </label>
          <select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value as ContactRole)}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] text-sm"
          >
            <option value="family">Angehöriger / Familienmitglied</option>
            <option value="tandem-care">Tandem-Care (geteilte Betreuung)</option>
            <option value="legal-guardian">Rechtlicher Betreuer</option>
          </select>
          <p className="text-xs text-gray-500 mt-1">
            Die Rolle bestimmt den Zugriffsumfang und die Berechtigungen
          </p>
        </div>

        <div className="mb-4">
          <OraiDatePicker
            label="Consent-Datum"
            value={consentDateValue}
            onChange={(date) => {
              if (date) {
                setConsentDateValue(date);
                setConsentDate(date.toISOString().slice(0, 10));
              } else {
                setConsentDateValue(null);
                setConsentDate("");
              }
            }}
          />
          <p className="text-xs text-gray-500 mt-1">
            Datum der Einwilligung des Klienten zur Datenfreigabe
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        <div className="mb-4 p-3 bg-[var(--brand-mist)] border border-[var(--brand-mist)] rounded-md">
          <p className="text-xs text-[var(--brand-slate)]">
            <strong>Wichtig:</strong> Die Einladung kann nur mit ausdrücklicher Zustimmung des
            Klienten versendet werden. Bitte dokumentieren Sie das Consent-Gespräch.
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)] disabled:opacity-50"
          >
            {saving ? "Sende..." : "Einladung senden"}
          </button>
        </div>
      </div>
    </div>
  );
}

function CheckCircleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

function XCircleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

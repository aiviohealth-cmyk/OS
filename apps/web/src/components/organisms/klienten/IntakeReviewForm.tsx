"use client";

import { useEffect, useState } from "react";
import type { KlientIntakeDaten, IntakeMethod, Medikament } from "./types";
import { GkvSearchCombobox } from "../../molecules/GkvSearchCombobox";
import { AddressAutocomplete } from "../../molecules/AddressAutocomplete";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

interface IntakeReviewFormProps {
  method: IntakeMethod;
  initialData: KlientIntakeDaten;
  onSuccess: () => void;
  onBack: () => void;
}

type SubmitState = "idle" | "saving" | "done" | "error";

export function IntakeReviewForm({
  method,
  initialData,
  onSuccess,
  onBack,
}: IntakeReviewFormProps) {
  const [data, setData] = useState<KlientIntakeDaten>(initialData);
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [kostentraeger, setKostentraeger] = useState<{ id: string; name: string }[]>([]);
  const [loadingKostentraeger, setLoadingKostentraeger] = useState(true);
  const [errorKostentraeger, setErrorKostentraeger] = useState<string | null>(null);

  const isVerordnung = method === "verordnung_qr";
  const isMedikationsplan = method === "medikationsplan_qr";

  const set = (key: keyof KlientIntakeDaten, value: string) =>
    setData((prev) => ({ ...prev, [key]: value }));

  // Lade Kostenträger beim Mount
  useEffect(() => {
    const fetchKostentraeger = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/v1/kostentraeger?limit=100`, {
          credentials: "include",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const body = await res.json();
        setKostentraeger(body.data || []);
      } catch (err) {
        setErrorKostentraeger(
          err instanceof Error ? err.message : "Konnte Kostenträger nicht laden"
        );
      } finally {
        setLoadingKostentraeger(false);
      }
    };
    fetchKostentraeger();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitState("saving");
    setSubmitError(null);

    try {
      const res = await fetch(`${API_BASE}/api/v1/patients`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(dataToApiPayload(data)),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.error?.message ?? body?.message ?? `Fehler (${res.status})`);
      }
      setSubmitState("done");
      onSuccess();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Speichern fehlgeschlagen");
      setSubmitState("error");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5 pb-8" noValidate>
      <SectionHeader
        icon={<PersonIcon className="w-5 h-5" />}
        title="Stammdaten"
        badge={method !== "manuell" ? methodBadge(method) : undefined}
      />

      <div className="grid grid-cols-2 gap-3">
        <FormField label="Vorname" required>
          <input
            type="text"
            value={data.vorname ?? ""}
            onChange={(e) => set("vorname", e.target.value)}
            placeholder="Max"
            autoComplete="given-name"
            className={inputClass}
            required
          />
        </FormField>
        <FormField label="Nachname" required>
          <input
            type="text"
            value={data.nachname ?? ""}
            onChange={(e) => set("nachname", e.target.value)}
            placeholder="Mustermann"
            autoComplete="family-name"
            className={inputClass}
            required
          />
        </FormField>
      </div>

      <FormField label="Geburtsdatum">
        <input
          type="date"
          value={data.geburtsdatum ?? ""}
          onChange={(e) => set("geburtsdatum", e.target.value)}
          className={inputClass}
        />
      </FormField>

      {/* Pflegegrad Dropdown */}
      <FormField label="Pflegegrad" required>
        <select
          value={data.pflegeGrad ?? ""}
          onChange={(e) => set("pflegeGrad", e.target.value)}
          className={inputClass}
          required
        >
          <option value="">Pflegegrad auswählen</option>
          <option value="pg0">Beantragt (pg0)</option>
          <option value="pg1">PG 1</option>
          <option value="pg2">PG 2</option>
          <option value="pg3">PG 3</option>
          <option value="pg4">PG 4</option>
          <option value="pg5">PG 5</option>
        </select>
      </FormField>

      {/* Kostenträger Dropdown */}
      <div className="flex flex-col gap-3">
        {errorKostentraeger && (
          <p className="text-sm text-red-600 text-center">{errorKostentraeger}</p>
        )}

        {loadingKostentraeger && <p className="text-sm text-gray-600 text-center">Laden...</p>}

        {kostentraeger.length === 0 && !loadingKostentraeger && !errorKostentraeger && (
          <p className="text-sm text-gray-600 text-center">Keine Kostenträger gefunden</p>
        )}

        {kostentraeger.length > 0 && (
          <FormField label="Kostenträger" required>
            <select
              value={data.kostentraegerId ?? ""}
              onChange={(e) => setData((prev) => ({ ...prev, kostentraegerId: e.target.value }))}
              className={inputClass}
              required
            >
              <option value="">Kostenträger auswählen</option>
              {kostentraeger.map((kt) => (
                <option key={kt.id} value={kt.id}>
                  {kt.name}
                </option>
              ))}
            </select>
          </FormField>
        )}
      </div>

      <FormField label="Versicherungsnummer">
        <input
          type="text"
          value={data.versichertenNummer ?? ""}
          onChange={(e) => set("versichertenNummer", e.target.value)}
          placeholder="A123456789"
          className={inputClass}
          pattern="[A-Z]{1}[0-9]{9}"
          title="Format: Buchstabe + 9 Ziffern (z.B. A123456789)"
        />
      </FormField>

      <FormField label="Krankenkasse">
        <GkvSearchCombobox
          value={data.krankenkasse ?? ""}
          inputClass={inputClass}
          onChange={(val) => set("krankenkasse", val)}
          onSelect={(name, id) =>
            setData((prev) => ({ ...prev, krankenkasse: name, kostentraegerId: id }))
          }
        />
      </FormField>

      <div className="grid grid-cols-3 gap-3">
        <FormField label="Straße" className="col-span-2">
          <AddressAutocomplete
            value={data.strasse ?? ""}
            inputClass={inputClass}
            onChange={(val) => set("strasse", val)}
            onSelect={(addr) =>
              setData((prev) => ({
                ...prev,
                strasse: addr.street,
                hausnummer: addr.houseNumber,
                plz: addr.postalCode,
                ort: addr.city,
              }))
            }
          />
        </FormField>
        <FormField label="Nr.">
          <input
            type="text"
            value={data.hausnummer ?? ""}
            onChange={(e) => set("hausnummer", e.target.value)}
            placeholder="1a"
            className={inputClass}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <FormField label="PLZ">
          <input
            type="text"
            value={data.plz ?? ""}
            onChange={(e) => set("plz", e.target.value)}
            placeholder="80333"
            inputMode="numeric"
            pattern="[0-9]{5}"
            className={inputClass}
          />
        </FormField>
        <FormField label="Ort" className="col-span-2">
          <input
            type="text"
            value={data.ort ?? ""}
            onChange={(e) => set("ort", e.target.value)}
            placeholder="München"
            autoComplete="address-level2"
            className={inputClass}
          />
        </FormField>
      </div>

      {/* Verordnung fields */}
      {isVerordnung && (
        <>
          <SectionHeader
            icon={<FileIcon className="w-5 h-5" />}
            title="Verordnung"
            badge="Aus QR"
          />
          <FormField label="ICD-Diagnosen (kommagetrennt)">
            <input
              type="text"
              value={data.icdDiagnosen?.join(", ") ?? ""}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  icdDiagnosen: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                }))
              }
              placeholder="F32.9, Z74.0"
              className={inputClass}
            />
          </FormField>
          <FormField label="Verordnete Leistungen (kommagetrennt)">
            <textarea
              value={data.verordneteLeistungen?.join(", ") ?? ""}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  verordneteLeistungen: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                }))
              }
              placeholder="LK 1a, LK 4"
              rows={2}
              className={`${inputClass} resize-none`}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Verordnung von">
              <input
                type="date"
                value={data.verordnungVon ?? ""}
                onChange={(e) => set("verordnungVon", e.target.value)}
                className={inputClass}
              />
            </FormField>
            <FormField label="Verordnung bis">
              <input
                type="date"
                value={data.verordnungBis ?? ""}
                onChange={(e) => set("verordnungBis", e.target.value)}
                className={inputClass}
              />
            </FormField>
          </div>
          <FormField label="Arzt">
            <input
              type="text"
              value={data.arzt ?? ""}
              onChange={(e) => set("arzt", e.target.value)}
              placeholder="Dr. med. Müller"
              className={inputClass}
            />
          </FormField>
          <FormField label="Praxis">
            <input
              type="text"
              value={data.praxis ?? ""}
              onChange={(e) => set("praxis", e.target.value)}
              placeholder="Praxis am Markt"
              className={inputClass}
            />
          </FormField>
        </>
      )}

      {/* Medikationsplan fields */}
      {isMedikationsplan && (data.medikamente?.length ?? 0) > 0 && (
        <>
          <SectionHeader
            icon={<PillIcon className="w-5 h-5" />}
            title={`Medikamente (${data.medikamente!.length})`}
            badge="Aus QR"
          />
          <div className="flex flex-col gap-3">
            {data.medikamente!.map((med, i) => (
              <MedikamentCard
                key={med.name}
                med={med}
                onChange={(updated) =>
                  setData((prev) => {
                    const meds = [...(prev.medikamente ?? [])];
                    meds[i] = updated;
                    return { ...prev, medikamente: meds };
                  })
                }
              />
            ))}
          </div>
        </>
      )}

      {submitError && <p className="text-sm text-red-600 text-center">{submitError}</p>}

      <div className="flex flex-col gap-3 pt-2">
        <button
          type="submit"
          disabled={submitState === "saving"}
          className="w-full py-5 bg-blue-600 text-white font-bold text-lg rounded-2xl shadow-md active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-blue-300 disabled:opacity-60"
        >
          {submitState === "saving" ? "Wird gespeichert…" : "Klient anlegen"}
        </button>
        <button
          type="button"
          onClick={onBack}
          className="w-full py-3 text-gray-500 font-medium rounded-xl active:scale-95 transition-transform"
        >
          Zurück
        </button>
      </div>
    </form>
  );
}

function MedikamentCard({
  med,
  onChange,
}: {
  med: Medikament;
  onChange: (m: Medikament) => void;
}) {
  const set = (key: keyof Medikament, val: string) => onChange({ ...med, [key]: val || undefined });

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-4 flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Medikament" className="col-span-2">
          <input
            type="text"
            value={med.name}
            onChange={(e) => set("name", e.target.value)}
            className={inputClass}
            required
          />
        </FormField>
        <FormField label="Stärke">
          <input
            type="text"
            value={med.staerke ?? ""}
            onChange={(e) => set("staerke", e.target.value)}
            placeholder="10mg"
            className={inputClass}
          />
        </FormField>
        <FormField label="Form">
          <input
            type="text"
            value={med.darreichungsform ?? ""}
            onChange={(e) => set("darreichungsform", e.target.value)}
            placeholder="Tablette"
            className={inputClass}
          />
        </FormField>
      </div>
      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
          Dosierung
        </p>
        <div className="grid grid-cols-4 gap-2">
          {(
            [
              ["Mo", "dosierungMorgens"],
              ["Mi", "dosierungMittags"],
              ["Ab", "dosierungAbends"],
              ["Na", "dosierungNachts"],
            ] as [string, keyof Medikament][]
          ).map(([slot, key]) => (
            <div key={slot} className="flex flex-col items-center gap-1">
              <span className="text-xs text-gray-400">{slot}</span>
              <input
                type="text"
                value={(med[key] as string | undefined) ?? ""}
                onChange={(e) => set(key, e.target.value)}
                placeholder="0"
                className="w-full text-center border border-gray-200 rounded-lg py-2 text-sm"
              />
            </div>
          ))}
        </div>
      </div>
      {med.einnahmehinweis !== undefined && (
        <FormField label="Hinweis">
          <input
            type="text"
            value={med.einnahmehinweis ?? ""}
            onChange={(e) => set("einnahmehinweis", e.target.value)}
            className={inputClass}
          />
        </FormField>
      )}
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function dataToApiPayload(d: KlientIntakeDaten) {
  return {
    firstName: d.vorname,
    lastName: d.nachname,
    dateOfBirth: d.geburtsdatum,
    pflegeGrad: d.pflegeGrad,
    kostentraegerId: d.kostentraegerId,
    versichertenNummer: d.versichertenNummer,
    krankenkasse: d.krankenkasse,
    address: {
      street: d.strasse,
      houseNumber: d.hausnummer,
      postalCode: d.plz,
      city: d.ort,
    },
    verordnung:
      d.icdDiagnosen || d.verordneteLeistungen
        ? {
            icdCodes: d.icdDiagnosen,
            leistungen: d.verordneteLeistungen,
            von: d.verordnungVon,
            bis: d.verordnungBis,
            arzt: d.arzt,
            praxis: d.praxis,
          }
        : undefined,
    medikamente: d.medikamente,
  };
}

function methodBadge(method: IntakeMethod): string {
  if (method === "nfc") return "NFC";
  if (method === "verordnung_qr") return "QR-Verordnung";
  if (method === "medikationsplan_qr") return "QR-Medikationsplan";
  return "";
}

// ── Small building blocks ─────────────────────────────────────────────────────

const inputClass =
  "w-full border border-gray-200 rounded-xl px-3 py-3 text-base text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white";

function FormField({
  label,
  required,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1 ${className ?? ""}`}>
      {/* biome-ignore lint/a11y/noLabelWithoutControl: label wraps input control via children */}
      <label className="flex flex-col gap-1 text-xs font-semibold text-gray-500">
        <span>
          {label}
          {required && <span className="text-red-500 ml-0.5">*</span>}
        </span>
        {children}
      </label>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  badge,
}: {
  icon: React.ReactNode;
  title: string;
  badge?: string;
}) {
  return (
    <div className="flex items-center gap-2 mt-2">
      <span className="text-blue-500">{icon}</span>
      <span className="font-semibold text-gray-800 text-base">{title}</span>
      {badge && (
        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
          {badge}
        </span>
      )}
    </div>
  );
}

function PersonIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function FileIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

function PillIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.5 20H4a2 2 0 0 1-2-2V5c0-1.1.9-2 2-2h3.93a2 2 0 0 1 1.66.9l.82 1.2a2 2 0 0 0 1.66.9H20a2 2 0 0 1 2 2v3" />
      <circle cx="18" cy="18" r="3" />
      <path d="M18 15v6M15 18h6" />
    </svg>
  );
}

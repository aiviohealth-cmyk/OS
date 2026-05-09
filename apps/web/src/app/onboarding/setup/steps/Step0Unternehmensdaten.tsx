"use client";

import { useState, useId } from "react";
import type { SetupData } from "../SetupWizard";

interface Props {
  data: SetupData;
  onNext: (data: Partial<SetupData>) => void;
}

const inputBase =
  "w-full px-3 py-3 text-sm rounded-lg border bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:border-transparent transition-colors min-h-[44px]";

function fieldClass(error?: string) {
  return `${inputBase} ${error ? "border-red-400 focus:ring-red-400" : "border-slate-300 focus:ring-blue-500"}`;
}

type Errors = Partial<
  Record<
    keyof Pick<
      SetupData,
      "strasse" | "hausNr" | "plz" | "ort" | "telefon" | "email"
    >,
    string
  >
>;

export default function Step0Unternehmensdaten({ data, onNext }: Props) {
  const uid = useId();
  const [strasse, setStrasse] = useState(data.strasse ?? "");
  const [hausNr, setHausNr] = useState(data.hausNr ?? "");
  const [plz, setPlz] = useState(data.plz ?? "");
  const [ort, setOrt] = useState(data.ort ?? "");
  const [telefon, setTelefon] = useState(data.telefon ?? "");
  const [email, setEmail] = useState(data.email ?? "");
  const [website, setWebsite] = useState(data.website ?? "");
  const [errors, setErrors] = useState<Errors>({});

  function validate(): Errors {
    const e: Errors = {};
    if (!strasse.trim()) e.strasse = "Pflichtfeld";
    if (!hausNr.trim()) e.hausNr = "Pflichtfeld";
    if (!plz.trim()) e.plz = "Pflichtfeld";
    else if (!/^\d{5}$/.test(plz.trim())) e.plz = "5-stellige PLZ";
    if (!ort.trim()) e.ort = "Pflichtfeld";
    if (!telefon.trim()) e.telefon = "Pflichtfeld";
    if (!email.trim()) e.email = "Pflichtfeld";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      e.email = "Ungültiges E-Mail-Format";
    return e;
  }

  function handleSubmit() {
    const e = validate();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    onNext({
      strasse: strasse.trim(),
      hausNr: hausNr.trim(),
      plz: plz.trim(),
      ort: ort.trim(),
      telefon: telefon.trim(),
      email: email.trim(),
      website: website.trim() || undefined,
    });
  }

  function clearError(field: keyof Errors) {
    setErrors((prev: Errors) => ({ ...prev, [field]: undefined }));
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-1">
          Unternehmensdaten
        </h2>
        <p className="text-sm text-slate-500">
          Hinterlegen Sie die Kontaktdaten Ihres Pflegedienstes.
        </p>
      </div>

      {/* Address row */}
      <div className="flex gap-3">
        <div className="flex-1">
          <label
            htmlFor={`${uid}-strasse`}
            className="block text-sm font-medium text-slate-700 mb-1"
          >
            Straße{" "}
            <span className="text-red-500" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id={`${uid}-strasse`}
            type="text"
            autoComplete="street-address"
            value={strasse}
            onChange={(e) => {
              setStrasse(e.target.value);
              clearError("strasse");
            }}
            placeholder="Musterstraße"
            className={fieldClass(errors.strasse)}
            aria-describedby={errors.strasse ? `${uid}-strasse-err` : undefined}
          />
          {errors.strasse && (
            <p
              id={`${uid}-strasse-err`}
              role="alert"
              className="mt-1 text-xs text-red-600"
            >
              {errors.strasse}
            </p>
          )}
        </div>
        <div className="w-24">
          <label
            htmlFor={`${uid}-hausnr`}
            className="block text-sm font-medium text-slate-700 mb-1"
          >
            Nr.{" "}
            <span className="text-red-500" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id={`${uid}-hausnr`}
            type="text"
            value={hausNr}
            onChange={(e) => {
              setHausNr(e.target.value);
              clearError("hausNr");
            }}
            placeholder="12a"
            className={fieldClass(errors.hausNr)}
            aria-describedby={errors.hausNr ? `${uid}-hausnr-err` : undefined}
          />
          {errors.hausNr && (
            <p
              id={`${uid}-hausnr-err`}
              role="alert"
              className="mt-1 text-xs text-red-600"
            >
              {errors.hausNr}
            </p>
          )}
        </div>
      </div>

      {/* PLZ / Ort row */}
      <div className="flex gap-3">
        <div className="w-32">
          <label
            htmlFor={`${uid}-plz`}
            className="block text-sm font-medium text-slate-700 mb-1"
          >
            PLZ{" "}
            <span className="text-red-500" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id={`${uid}-plz`}
            type="text"
            inputMode="numeric"
            maxLength={5}
            autoComplete="postal-code"
            value={plz}
            onChange={(e) => {
              setPlz(e.target.value);
              clearError("plz");
            }}
            placeholder="12345"
            className={fieldClass(errors.plz)}
            aria-describedby={errors.plz ? `${uid}-plz-err` : undefined}
          />
          {errors.plz && (
            <p
              id={`${uid}-plz-err`}
              role="alert"
              className="mt-1 text-xs text-red-600"
            >
              {errors.plz}
            </p>
          )}
        </div>
        <div className="flex-1">
          <label
            htmlFor={`${uid}-ort`}
            className="block text-sm font-medium text-slate-700 mb-1"
          >
            Ort{" "}
            <span className="text-red-500" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id={`${uid}-ort`}
            type="text"
            autoComplete="address-level2"
            value={ort}
            onChange={(e) => {
              setOrt(e.target.value);
              clearError("ort");
            }}
            placeholder="Musterstadt"
            className={fieldClass(errors.ort)}
            aria-describedby={errors.ort ? `${uid}-ort-err` : undefined}
          />
          {errors.ort && (
            <p
              id={`${uid}-ort-err`}
              role="alert"
              className="mt-1 text-xs text-red-600"
            >
              {errors.ort}
            </p>
          )}
        </div>
      </div>

      {/* Telefon */}
      <div>
        <label
          htmlFor={`${uid}-telefon`}
          className="block text-sm font-medium text-slate-700 mb-1"
        >
          Telefon{" "}
          <span className="text-red-500" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id={`${uid}-telefon`}
          type="tel"
          autoComplete="tel"
          value={telefon}
          onChange={(e) => {
            setTelefon(e.target.value);
            clearError("telefon");
          }}
          placeholder="+49 221 1234567"
          className={fieldClass(errors.telefon)}
          aria-describedby={errors.telefon ? `${uid}-telefon-err` : undefined}
        />
        {errors.telefon && (
          <p
            id={`${uid}-telefon-err`}
            role="alert"
            className="mt-1 text-xs text-red-600"
          >
            {errors.telefon}
          </p>
        )}
      </div>

      {/* E-Mail */}
      <div>
        <label
          htmlFor={`${uid}-email`}
          className="block text-sm font-medium text-slate-700 mb-1"
        >
          Geschäftliche E-Mail{" "}
          <span className="text-red-500" aria-hidden="true">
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
            clearError("email");
          }}
          placeholder="info@pflegedienst.de"
          className={fieldClass(errors.email)}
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

      {/* Website (optional) */}
      <div>
        <label
          htmlFor={`${uid}-website`}
          className="block text-sm font-medium text-slate-700 mb-1"
        >
          Website{" "}
          <span className="text-xs text-slate-400 font-normal">(optional)</span>
        </label>
        <input
          id={`${uid}-website`}
          type="url"
          autoComplete="url"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          placeholder="https://www.pflegedienst.de"
          className={fieldClass()}
        />
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={handleSubmit}
          className="w-full min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          Weiter →
        </button>
      </div>
    </div>
  );
}

"use client";

import { useState, useId } from "react";
import type { SetupData } from "../SetupWizard";

interface Props {
  data: SetupData;
  onNext: (data: Partial<SetupData>) => void;
  onBack: () => void;
}

function formatIban(raw: string): string {
  const clean = raw.replace(/\s+/g, "").toUpperCase();
  return clean.replace(/(.{4})/g, "$1 ").trim();
}

function validateIban(iban: string): string | null {
  const clean = iban.replace(/\s+/g, "").toUpperCase();
  if (!clean.startsWith("DE")) return "IBAN muss mit DE beginnen";
  if (clean.length !== 22)
    return "Deutsche IBAN hat 22 Zeichen (DE + 20 Stellen)";
  if (!/^DE\d{20}$/.test(clean)) return "Ungültiges IBAN-Format";
  return null;
}

type Errors = Partial<Record<"iban" | "bic" | "kontoinhaber", string>>;

export default function Step6Bankverbindung({ data, onNext, onBack }: Props) {
  const uid = useId();
  const [iban, setIban] = useState(data.iban ?? "");
  const [bic, setBic] = useState(data.bic ?? "");
  const [kontoinhaber, setKontoinhaber] = useState(data.kontoinhaber ?? "");
  const [errors, setErrors] = useState<Errors>({});

  const inputBase =
    "w-full px-3 py-3 text-sm rounded-lg border bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:border-transparent min-h-[44px] transition-colors";

  function fieldClass(err?: string) {
    return `${inputBase} ${err ? "border-red-400 focus:ring-red-400" : "border-slate-300 focus:ring-blue-500"}`;
  }

  function validate(): Errors {
    const e: Errors = {};
    const ibanErr = validateIban(iban.replace(/\s+/g, ""));
    if (!iban.trim()) e.iban = "Pflichtfeld";
    else if (ibanErr) e.iban = ibanErr;
    if (!kontoinhaber.trim()) e.kontoinhaber = "Pflichtfeld";
    return e;
  }

  function handleIbanChange(val: string) {
    const clean = val.replace(/\s+/g, "").toUpperCase();
    setIban(formatIban(clean));
    setErrors((p: Errors) => ({ ...p, iban: undefined }));
  }

  function handleNext() {
    const e = validate();
    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }
    onNext({
      iban: iban.replace(/\s+/g, ""),
      bic: bic.trim().toUpperCase() || undefined,
      kontoinhaber: kontoinhaber.trim(),
    });
  }

  const ibanClean = iban.replace(/\s+/g, "");
  const ibanLiveError = ibanClean.length > 4 ? validateIban(ibanClean) : null;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-800 mb-1">
          Bankverbindung
        </h2>
        <p className="text-sm text-slate-500">
          Für SEPA-Lastschrift und Abrechnungsversand benötigen wir Ihre
          Bankdaten.
        </p>
      </div>

      {/* Kontoinhaber */}
      <div>
        <label
          htmlFor={`${uid}-inhaber`}
          className="block text-sm font-medium text-slate-700 mb-1"
        >
          Kontoinhaber{" "}
          <span className="text-red-500" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id={`${uid}-inhaber`}
          type="text"
          autoComplete="name"
          value={kontoinhaber}
          onChange={(e) => {
            setKontoinhaber(e.target.value);
            setErrors((p: Errors) => ({ ...p, kontoinhaber: undefined }));
          }}
          placeholder="Pflegedienst Muster GmbH"
          className={fieldClass(errors.kontoinhaber)}
          aria-describedby={
            errors.kontoinhaber ? `${uid}-inhaber-err` : undefined
          }
        />
        {errors.kontoinhaber && (
          <p
            id={`${uid}-inhaber-err`}
            role="alert"
            className="mt-1 text-xs text-red-600"
          >
            {errors.kontoinhaber}
          </p>
        )}
      </div>

      {/* IBAN */}
      <div>
        <label
          htmlFor={`${uid}-iban`}
          className="block text-sm font-medium text-slate-700 mb-1"
        >
          IBAN{" "}
          <span className="text-red-500" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id={`${uid}-iban`}
          type="text"
          inputMode="text"
          autoComplete="off"
          value={iban}
          onChange={(e) => handleIbanChange(e.target.value)}
          placeholder="DE89 3704 0044 0532 0130 00"
          maxLength={27}
          className={`${fieldClass(errors.iban)} font-mono tracking-wider`}
          aria-describedby={
            errors.iban
              ? `${uid}-iban-err`
              : ibanLiveError
                ? `${uid}-iban-hint`
                : undefined
          }
        />
        {errors.iban && (
          <p
            id={`${uid}-iban-err`}
            role="alert"
            className="mt-1 text-xs text-red-600"
          >
            {errors.iban}
          </p>
        )}
        {!errors.iban && ibanLiveError && (
          <p id={`${uid}-iban-hint`} className="mt-1 text-xs text-amber-600">
            {ibanLiveError}
          </p>
        )}
        {!errors.iban && !ibanLiveError && ibanClean.length === 22 && (
          <p className="mt-1 text-xs text-green-600">IBAN-Format korrekt ✓</p>
        )}
      </div>

      {/* BIC (optional) */}
      <div>
        <label
          htmlFor={`${uid}-bic`}
          className="block text-sm font-medium text-slate-700 mb-1"
        >
          BIC{" "}
          <span className="text-xs text-slate-400 font-normal">(optional)</span>
        </label>
        <input
          id={`${uid}-bic`}
          type="text"
          autoComplete="off"
          value={bic}
          onChange={(e) => setBic(e.target.value.toUpperCase())}
          placeholder="COBADEFFXXX"
          maxLength={11}
          className={`${fieldClass()} font-mono uppercase`}
        />
      </div>

      {/* Security note */}
      <div className="flex items-start gap-3 rounded-lg bg-slate-50 border border-slate-200 px-4 py-3">
        <svg
          className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
          />
        </svg>
        <p className="text-xs text-slate-500 leading-relaxed">
          Bankdaten werden verschlüsselt übertragen und nur für SEPA-Mandate und
          Abrechnungsversand genutzt. Kein Zugriff Dritter.
        </p>
      </div>

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="w-1/3 min-h-[48px] bg-white text-slate-700 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
        >
          ← Zurück
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="flex-1 min-h-[48px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 active:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          Einrichtung abschließen →
        </button>
      </div>
    </div>
  );
}

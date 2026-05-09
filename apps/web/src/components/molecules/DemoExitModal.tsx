"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { demoClient, formatIban, isValidIbanFormat } from "@/lib/api/demo";

type Step = "form" | "confirm" | "provisioning";

interface DemoExitModalProps {
  open: boolean;
  onClose: () => void;
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Schließen"
      className="absolute top-4 right-4 rounded-full p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    </button>
  );
}

interface SepaFormData {
  iban: string;
  accountHolder: string;
}

interface FormStepProps {
  onNext: (data: SepaFormData) => void;
  onCancel: () => void;
}

function FormStep({ onNext, onCancel }: FormStepProps) {
  const uid = useId();
  const [iban, setIban] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [errors, setErrors] = useState<{
    iban?: string;
    accountHolder?: string;
  }>({});
  function inputClass(hasError: boolean) {
    return `w-full px-3 py-3 text-sm rounded-xl border bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:border-transparent transition-colors ${
      hasError
        ? "border-red-400 focus:ring-red-400"
        : "border-slate-200 focus:ring-blue-500"
    }`;
  }

  function handleIbanChange(raw: string) {
    const upper = raw.toUpperCase().replace(/[^A-Z0-9 ]/g, "");
    setIban(upper);
    if (errors.iban) setErrors((e) => ({ ...e, iban: undefined }));
  }

  function validate() {
    const next: { iban?: string; accountHolder?: string } = {};
    if (!accountHolder.trim())
      next.accountHolder = "Kontoinhaber ist erforderlich";
    if (!iban.trim()) {
      next.iban = "IBAN ist erforderlich";
    } else if (!isValidIbanFormat(iban)) {
      next.iban = "Ungültige IBAN";
    }
    return next;
  }

  function handleSubmit() {
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    onNext({ iban: formatIban(iban), accountHolder: accountHolder.trim() });
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Demo beenden &amp; aktivieren
        </h2>
        <p className="text-sm text-slate-500 mt-1 leading-relaxed">
          Geben Sie Ihre Zahlungsdaten ein. Wir richten Ihr Produktivsystem per
          SEPA-Lastschrift ein. Demo-Daten werden <strong>nicht</strong>{" "}
          übernommen.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label
            htmlFor={`${uid}-holder`}
            className="block text-sm font-medium text-slate-700 mb-1"
          >
            Kontoinhaber{" "}
            <span aria-hidden="true" className="text-red-500">
              *
            </span>
          </label>
          <input
            id={`${uid}-holder`}
            type="text"
            autoComplete="name"
            value={accountHolder}
            onChange={(e) => {
              setAccountHolder(e.target.value);
              if (errors.accountHolder)
                setErrors((er) => ({ ...er, accountHolder: undefined }));
            }}
            placeholder="Max Mustermann"
            className={inputClass(!!errors.accountHolder)}
          />
          {errors.accountHolder && (
            <p role="alert" className="text-xs text-red-600 mt-1">
              {errors.accountHolder}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor={`${uid}-iban`}
            className="block text-sm font-medium text-slate-700 mb-1"
          >
            IBAN{" "}
            <span aria-hidden="true" className="text-red-500">
              *
            </span>
          </label>
          <input
            id={`${uid}-iban`}
            type="text"
            autoComplete="off"
            inputMode="text"
            value={iban}
            onChange={(e) => handleIbanChange(e.target.value)}
            placeholder="DE89 3704 0044 0532 0130 00"
            className={`${inputClass(!!errors.iban)} font-mono tracking-wider`}
            maxLength={34}
          />
          {errors.iban && (
            <p role="alert" className="text-xs text-red-600 mt-1">
              {errors.iban}
            </p>
          )}
        </div>
      </div>

      <div className="pt-1 space-y-2">
        <button
          type="button"
          onClick={handleSubmit}
          className="w-full min-h-[48px] bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 active:bg-blue-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          Weiter zur Bestätigung →
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="w-full min-h-[44px] border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors"
        >
          Abbrechen
        </button>
      </div>
    </div>
  );
}

interface ConfirmStepProps {
  iban: string;
  accountHolder: string;
  onConfirm: () => void;
  onBack: () => void;
}

function ConfirmStep({
  iban,
  accountHolder,
  onConfirm,
  onBack,
}: ConfirmStepProps) {
  const [agreed, setAgreed] = useState(false);
  const agreementId = useId();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          SEPA-Lastschriftmandat bestätigen
        </h2>
        <p className="text-sm text-slate-500 mt-1 leading-relaxed">
          Bitte prüfen Sie Ihre Daten und erteilen Sie das SEPA-Mandat.
        </p>
      </div>

      <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-2 text-sm">
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 shrink-0">Kontoinhaber</span>
          <span className="font-medium text-slate-900 text-right">
            {accountHolder}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 shrink-0">IBAN</span>
          <span className="font-mono font-medium text-slate-900 text-right tracking-wider">
            {iban}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-slate-500 shrink-0">Zahlungsart</span>
          <span className="font-medium text-slate-900">SEPA-Lastschrift</span>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-800 leading-relaxed">
        <strong>Wichtiger Hinweis:</strong> Demo-Daten (Musterklienten,
        Beispieltouren) werden <strong>nicht</strong> in Ihr Produktivsystem
        übernommen. Nach Aktivierung werden Sie zu einem neuen
        Einrichtungsassistenten weitergeleitet.
      </div>

      <label
        htmlFor={agreementId}
        className="flex items-start gap-3 cursor-pointer group"
      >
        <div className="relative mt-0.5 shrink-0">
          <input
            id={agreementId}
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="sr-only"
          />
          <div
            className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
              agreed
                ? "bg-blue-600 border-blue-600"
                : "border-slate-300 group-hover:border-blue-400"
            }`}
            aria-hidden="true"
          >
            {agreed && (
              <svg
                className="w-3 h-3 text-white"
                viewBox="0 0 12 12"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M10 3L5 8.5 2 5.5"
                  stroke="white"
                  strokeWidth="1.5"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </div>
        </div>
        <span className="text-xs text-slate-600 leading-relaxed">
          Ich erteile hiermit das SEPA-Lastschriftmandat und stimme den{" "}
          <a
            href="/agb"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 underline hover:text-blue-700"
          >
            AGB
          </a>{" "}
          sowie der{" "}
          <a
            href="/datenschutz"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 underline hover:text-blue-700"
          >
            Datenschutzerklärung
          </a>{" "}
          zu.
        </span>
      </label>

      <div className="pt-1 space-y-2">
        <button
          type="button"
          onClick={onConfirm}
          disabled={!agreed}
          className="w-full min-h-[48px] bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 active:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          Mandat erteilen &amp; aktivieren
        </button>
        <button
          type="button"
          onClick={onBack}
          className="w-full min-h-[44px] border border-slate-200 text-slate-600 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors"
        >
          ← Zurück
        </button>
      </div>
    </div>
  );
}

function ProvisioningStep() {
  return (
    <div className="flex flex-col items-center justify-center py-8 gap-5 text-center">
      <div className="w-16 h-16 rounded-full bg-blue-50 flex items-center justify-center">
        <svg
          className="w-8 h-8 text-blue-600 animate-spin"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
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
      </div>
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Produktivsystem wird eingerichtet…
        </h2>
        <p className="text-sm text-slate-500 mt-1 leading-relaxed max-w-xs">
          Bitte warten Sie einen Moment. Sie werden automatisch weitergeleitet.
        </p>
      </div>
    </div>
  );
}

export function DemoExitModal({ open, onClose }: DemoExitModalProps) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("form");
  const [formData, setFormData] = useState<{
    iban: string;
    accountHolder: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function handleClose() {
    setStep("form");
    setFormData(null);
    setError(null);
    onClose();
  }

  async function handleConfirm() {
    if (!formData) return;
    setStep("provisioning");
    setError(null);

    try {
      const result = await demoClient.exitDemo({
        sepa: {
          iban: formData.iban,
          accountHolder: formData.accountHolder,
          bankName: "",
        },
      });

      if (result.onboardingToken) {
        localStorage.setItem("onboarding-token", result.onboardingToken);
      }

      router.push(result.redirectTo ?? "/onboarding");
    } catch {
      setError(
        "Fehler beim Einrichten des Produktivsystems. Bitte versuchen Sie es erneut.",
      );
      setStep("confirm");
    }
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: div preserves scroll-lock + backdrop; <dialog> lacks backdrop-blur support
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-exit-title"
      className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={step !== "provisioning" ? handleClose : undefined}
      onKeyDown={
        step !== "provisioning"
          ? (e) => e.key === "Escape" && handleClose()
          : undefined
      }
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 relative"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        {step !== "provisioning" && <CloseButton onClick={handleClose} />}

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {step === "form" && (
          <FormStep
            onNext={(data) => {
              setFormData(data);
              setStep("confirm");
            }}
            onCancel={handleClose}
          />
        )}

        {step === "confirm" && formData && (
          <ConfirmStep
            iban={formData.iban}
            accountHolder={formData.accountHolder}
            onConfirm={handleConfirm}
            onBack={() => setStep("form")}
          />
        )}

        {step === "provisioning" && <ProvisioningStep />}
      </div>
    </div>
  );
}

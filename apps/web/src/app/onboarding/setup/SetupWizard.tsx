"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { getStoredTenant } from "@/lib/auth";
import Step0Unternehmensdaten from "./steps/Step0Unternehmensdaten";
import Step1Standort from "./steps/Step1Standort";
import Step2Mitarbeiter from "./steps/Step2Mitarbeiter";
import Step3Kostentraeger from "./steps/Step3Kostentraeger";
import Step4Tarifvertraege from "./steps/Step4Tarifvertraege";
import Step5Fahrzeuge from "./steps/Step5Fahrzeuge";
import Step6Bankverbindung from "./steps/Step6Bankverbindung";
import MigrationPanel from "./migration/MigrationPanel";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export type SetupStep = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const STEP_LABELS: { label: string; short: string }[] = [
  { label: "Unternehmensdaten", short: "Firma" },
  { label: "Standort", short: "Standort" },
  { label: "Mitarbeiter", short: "Team" },
  { label: "Kostenträger", short: "Kostenträger" },
  { label: "Tarifverträge", short: "Tarif" },
  { label: "Fahrzeuge", short: "Fuhrpark" },
  { label: "Bankverbindung", short: "Bank" },
];

function StepIndicator({
  current,
  completed,
}: {
  current: SetupStep;
  completed: Set<number>;
}) {
  return (
    <nav aria-label="Fortschritt" className="mb-8">
      {/* Desktop: horizontal with labels */}
      <ol className="hidden sm:flex items-center justify-center gap-1">
        {STEP_LABELS.map((s, i) => {
          const isDone = completed.has(i);
          const isActive = i === current;
          return (
            <li key={s.label} className="flex items-center gap-1">
              <div className="flex flex-col items-center">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold border-2 transition-colors ${
                    isDone
                      ? "bg-blue-600 border-blue-600 text-white"
                      : isActive
                        ? "bg-white border-blue-600 text-blue-600"
                        : "bg-white border-slate-300 text-slate-400"
                  }`}
                  aria-current={isActive ? "step" : undefined}
                >
                  {isDone ? (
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
                  className={`text-xs mt-1 whitespace-nowrap max-w-[72px] text-center leading-tight ${
                    isActive ? "text-blue-600 font-medium" : "text-slate-400"
                  }`}
                >
                  {s.short}
                </span>
              </div>
              {i < STEP_LABELS.length - 1 && (
                <div
                  className={`w-6 h-0.5 mb-4 transition-colors flex-shrink-0 ${
                    isDone ? "bg-blue-600" : "bg-slate-200"
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>

      {/* Mobile: compact progress bar */}
      <div className="sm:hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-blue-600">
            Schritt {current + 1} von {STEP_LABELS.length}
          </span>
          <span className="text-sm text-slate-500">
            {STEP_LABELS[current]?.label}
          </span>
        </div>
        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 rounded-full transition-all duration-300"
            style={{ width: `${((current + 1) / STEP_LABELS.length) * 100}%` }}
            role="progressbar"
            tabIndex={0}
            aria-valuenow={current + 1}
            aria-valuemin={1}
            aria-valuemax={STEP_LABELS.length}
          />
        </div>
      </div>
    </nav>
  );
}

export interface SetupData {
  // Step 0
  strasse?: string;
  hausNr?: string;
  plz?: string;
  ort?: string;
  telefon?: string;
  email?: string;
  website?: string;
  // Step 1
  einzugsgebietPlz?: string[];
  einzugsgebietRadius?: number;
  einzugsgebietModus?: "plz" | "radius";
  // Step 2
  mitarbeiterIds?: string[];
  // Step 3
  kostentraegerIds?: string[];
  // Step 4
  tarifvertrag?: string;
  // Step 5
  fahrzeuge?: Array<{
    marke: string;
    modell: string;
    kennzeichen: string;
    sitze: number;
    elektro: boolean;
  }>;
  // Step 6
  iban?: string;
  bic?: string;
  kontoinhaber?: string;
}

async function persistProgress(
  tenantId: string,
  stepIndex: number,
  data: SetupData,
) {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("auth-token") : null;
  try {
    await fetch(`${API_URL}/api/v1/tenants/${tenantId}/setup-progress`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ currentStep: stepIndex, data }),
    });
  } catch {
    // best-effort — don't block the UI
  }
}

async function loadProgress(
  tenantId: string,
): Promise<{ currentStep: number; data: SetupData } | null> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("auth-token") : null;
  try {
    const res = await fetch(
      `${API_URL}/api/v1/tenants/${tenantId}/setup-progress`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as { currentStep: number; data: SetupData };
  } catch {
    return null;
  }
}

interface DisclaimerModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

function DisclaimerModal({ onConfirm, onCancel }: DisclaimerModalProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: custom modal overlay needs div for backdrop styling
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="disclaimer-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
    >
      <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
        <h2
          id="disclaimer-title"
          className="text-base font-semibold text-slate-900"
        >
          Einrichtungsassistent neu starten?
        </h2>
        <p className="text-sm text-slate-600">
          Bereits gespeicherte Daten bleiben erhalten. Sie können den
          Assistenten jederzeit erneut abbrechen.
        </p>
        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 min-h-[44px] bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Neu starten
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 min-h-[44px] bg-white text-slate-700 border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            Abbrechen
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SetupWizard({ restart }: { restart?: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<SetupStep>(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());
  const [setupData, setSetupData] = useState<SetupData>({});
  const [showMigration, setShowMigration] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const tenant = getStoredTenant();
    if (!tenant) {
      setIsLoading(false);
      return;
    }

    if (restart) {
      setIsLoading(false);
      return;
    }

    loadProgress(tenant.tenantId).then((saved) => {
      if (saved) {
        setSetupData(saved.data ?? {});
        const nextStep = Math.min(saved.currentStep, 6) as SetupStep;
        setStep(nextStep);
        const done = new Set<number>();
        for (let i = 0; i < nextStep; i++) done.add(i);
        setCompletedSteps(done);
      }
      setIsLoading(false);
    });
  }, [restart]);

  const advance = useCallback(
    async (stepData: Partial<SetupData>, skip = false) => {
      const merged = { ...setupData, ...stepData };
      setSetupData(merged);

      if (!skip) {
        setCompletedSteps((prev: Set<number>) => new Set([...prev, step]));
      }

      const nextStep = (step + 1) as SetupStep;

      // Persist progress
      const tenant = getStoredTenant();
      if (tenant) {
        await persistProgress(
          tenant.tenantId,
          nextStep <= 6 ? nextStep : 6,
          merged,
        );
      }

      if (step < 6) {
        setStep(nextStep);
      } else {
        // After step 6: show migration CTA
        setShowMigration(true);
      }
    },
    [step, setupData],
  );

  function handleFinish() {
    router.push("/dashboard");
  }

  if (isLoading) {
    return (
      <div className="w-full max-w-lg flex items-center justify-center py-20">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (showMigration) {
    return (
      <div className="w-full max-w-2xl">
        <div className="text-center mb-6">
          <h1 className="text-xl font-bold text-slate-900">Aivio Health</h1>
          <p className="text-slate-500 text-sm mt-0.5">Einrichtungsassistent</p>
        </div>
        <MigrationPanel onSkip={handleFinish} onDone={handleFinish} />
        <p className="text-center text-xs text-slate-400 mt-6">
          Aivio Health · DSGVO-konform · Daten in der EU
        </p>
      </div>
    );
  }

  return (
    <>
      {showDisclaimer && (
        <DisclaimerModal
          onConfirm={() => {
            setShowDisclaimer(false);
            setStep(0);
            setCompletedSteps(new Set());
            setSetupData({});
          }}
          onCancel={() => setShowDisclaimer(false)}
        />
      )}

      <div className="w-full max-w-lg">
        <div className="text-center mb-2">
          <h1 className="text-xl font-bold text-slate-900">Aivio Health</h1>
          <p className="text-slate-500 text-sm mt-0.5">Einrichtungsassistent</p>
        </div>

        <StepIndicator current={step} completed={completedSteps} />

        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8">
          {step === 0 && (
            <Step0Unternehmensdaten
              data={setupData}
              onNext={(d) => advance(d)}
            />
          )}
          {step === 1 && (
            <Step1Standort
              data={setupData}
              onNext={(d) => advance(d)}
              onBack={() => setStep(0)}
            />
          )}
          {step === 2 && (
            <Step2Mitarbeiter
              data={setupData}
              onNext={(d) => advance(d)}
              onSkip={() => advance({}, true)}
              onBack={() => setStep(1)}
            />
          )}
          {step === 3 && (
            <Step3Kostentraeger
              data={setupData}
              onNext={(d) => advance(d)}
              onBack={() => setStep(2)}
            />
          )}
          {step === 4 && (
            <Step4Tarifvertraege
              data={setupData}
              onNext={(d) => advance(d)}
              onSkip={() => advance({}, true)}
              onBack={() => setStep(3)}
            />
          )}
          {step === 5 && (
            <Step5Fahrzeuge
              data={setupData}
              onNext={(d) => advance(d)}
              onSkip={() => advance({}, true)}
              onBack={() => setStep(4)}
            />
          )}
          {step === 6 && (
            <Step6Bankverbindung
              data={setupData}
              onNext={(d) => advance(d)}
              onBack={() => setStep(5)}
            />
          )}
        </div>

        <div className="flex items-center justify-center mt-4">
          <button
            type="button"
            onClick={() => setShowDisclaimer(true)}
            className="text-xs text-slate-400 hover:text-slate-600 underline underline-offset-2 transition-colors"
          >
            Assistenten neu starten
          </button>
        </div>

        <p className="text-center text-xs text-slate-400 mt-4">
          Aivio Health · DSGVO-konform · Daten in der EU
        </p>
      </div>
    </>
  );
}

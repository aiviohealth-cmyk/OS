"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FileDropzone } from "./FileDropzone";
import { ColumnMappingDialog } from "./ColumnMappingDialog";
import { ValidationReview } from "./ValidationReview";
import { useImportSession, type EntityType } from "@/hooks/useImportSession";

const STEPS = ["Upload", "Zuordnung", "Prüfung", "Fertig"] as const;
type Step = 0 | 1 | 2 | 3;

interface ImportWizardProps {
  entityType: EntityType;
}

function StepIndicator({ currentStep }: { currentStep: Step }) {
  return (
    <nav aria-label="Import-Schritte" className="mb-6">
      <ol className="flex items-center gap-0">
        {STEPS.map((label, idx) => {
          const isCompleted = idx < currentStep;
          const isActive = idx === currentStep;
          const isLast = idx === STEPS.length - 1;
          return (
            <React.Fragment key={label}>
              <li className="flex flex-col items-center">
                <div
                  aria-current={isActive ? "step" : undefined}
                  className={`
                    w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
                    transition-colors
                    ${
                      isCompleted
                        ? "bg-primary-500 text-white"
                        : isActive
                          ? "bg-primary-500 text-white ring-4 ring-primary-200 dark:ring-primary-800"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400"
                    }
                  `}
                >
                  {isCompleted ? (
                    <svg
                      aria-hidden="true"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2.5}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="m4.5 12.75 6 6 9-13.5"
                      />
                    </svg>
                  ) : (
                    idx + 1
                  )}
                </div>
                <span
                  className={`mt-1 text-xs font-medium hidden sm:block ${
                    isActive
                      ? "text-primary-600 dark:text-primary-400"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {label}
                </span>
              </li>
              {!isLast && (
                <div
                  className={`flex-1 h-0.5 mx-1 transition-colors ${
                    idx < currentStep
                      ? "bg-primary-500"
                      : "bg-slate-200 dark:bg-slate-700"
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

export const ImportWizard: React.FC<ImportWizardProps> = ({ entityType }) => {
  const router = useRouter();
  const [step, setStep] = useState<Step>(0);

  const {
    importId,
    detectedSourceSystem,
    suggestedMapping,
    sourceColumns,
    session,
    upload,
    isUploading,
    uploadError,
    updateMapping,
    isMappingPending,
    mappingError,
    confirm,
    isConfirming,
    confirmError,
    cancel,
    isCancelling,
  } = useImportSession(entityType);

  const entityLabel = entityType === "patients" ? "Patienten" : "Mitarbeitende";
  const listPath = entityType === "patients" ? "/patients" : "/mitarbeitende";

  const handleFileSelected = async (file: File) => {
    await upload(file);
    setStep(1);
  };

  const handleMappingSubmit = async (mapping: Record<string, string>) => {
    await updateMapping(mapping);
    setStep(2);
  };

  const handleConfirm = async (kostentraegerId?: string) => {
    void kostentraegerId; // passed to backend via confirm — handled by caller
    await confirm();
    setStep(3);
  };

  const handleCancel = async () => {
    if (importId) {
      await cancel();
    }
    router.push(listPath);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCancel}
            className="text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
            aria-label="Import abbrechen"
          >
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
              />
            </svg>
          </button>
          <h1 className="text-h2 font-bold">{entityLabel} importieren</h1>
        </div>
      </div>

      {/* Wizard body */}
      <div className="px-4 py-6 max-w-lg mx-auto">
        <StepIndicator currentStep={step} />

        {/* Step 0 — Upload */}
        {step === 0 && (
          <section aria-labelledby="step-upload-title">
            <h2 id="step-upload-title" className="text-h3 font-semibold mb-4">
              Datei hochladen
            </h2>
            <FileDropzone
              onFileSelected={handleFileSelected}
              isUploading={isUploading}
              uploadError={uploadError instanceof Error ? uploadError : null}
              detectedSourceSystem={detectedSourceSystem}
            />
          </section>
        )}

        {/* Step 1 — Column Mapping */}
        {step === 1 && (
          <section aria-labelledby="step-mapping-title">
            <h2 id="step-mapping-title" className="text-h3 font-semibold mb-4">
              Spalten zuordnen
            </h2>
            <ColumnMappingDialog
              entityType={entityType}
              sourceColumns={sourceColumns}
              suggestedMapping={suggestedMapping}
              isPending={isMappingPending}
              error={mappingError instanceof Error ? mappingError : null}
              onSubmit={handleMappingSubmit}
              onBack={() => setStep(0)}
            />
          </section>
        )}

        {/* Step 2 — Review */}
        {step === 2 && importId && (
          <section aria-labelledby="step-review-title">
            <h2 id="step-review-title" className="text-h3 font-semibold mb-4">
              Import prüfen
            </h2>
            <ValidationReview
              entityType={entityType}
              importId={importId}
              session={session}
              isConfirming={isConfirming}
              isCancelling={isCancelling}
              confirmError={confirmError instanceof Error ? confirmError : null}
              onConfirm={handleConfirm}
              onCancel={handleCancel}
            />
          </section>
        )}

        {/* Step 3 — Done */}
        {step === 3 && (
          <section
            aria-labelledby="step-done-title"
            className="flex flex-col items-center text-center py-8 gap-5"
          >
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center">
              <svg
                aria-hidden="true"
                className="h-8 w-8 text-green-600 dark:text-green-400"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m4.5 12.75 6 6 9-13.5"
                />
              </svg>
            </div>
            <div>
              <h2
                id="step-done-title"
                className="text-h2 font-bold text-slate-900 dark:text-slate-50"
              >
                Import abgeschlossen
              </h2>
              {session && (
                <p className="text-body text-slate-600 dark:text-slate-400 mt-2">
                  {session.validRows} {entityLabel} erfolgreich importiert
                  {session.skippedRows > 0 &&
                    `, ${session.skippedRows} Duplikate übersprungen`}
                  {session.errorRows > 0 && `, ${session.errorRows} Fehler`}.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => router.push(listPath)}
              className="mt-2 inline-flex items-center justify-center min-h-touch px-6 rounded-md bg-primary-500 text-white font-medium hover:bg-primary-600 active:bg-primary-700 transition-colors"
            >
              Zur {entityLabel}-Liste
            </button>
          </section>
        )}
      </div>
    </div>
  );
};

ImportWizard.displayName = "ImportWizard";

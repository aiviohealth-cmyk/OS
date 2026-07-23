"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send, FileText, CheckCircle2, Loader2 } from "lucide-react";
import { submitElnwBundle } from "@/lib/api/kim";
import { toast } from "@/components/ui/Toaster";

interface Period {
  id: string;
  label: string;
}

const MOCK_PERIODS: Period[] = [
  { id: "period-06-2026", label: "Juni 2026" },
  { id: "period-05-2026", label: "Mai 2026" },
  { id: "period-04-2026", label: "April 2026" },
];

type Step = "select-period" | "confirm" | "sending" | "done";

export default function AbrechnungEinreichenPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("select-period");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!selectedPeriod) return;

    try {
      setStep("sending");
      setError(null);
      await submitElnwBundle(selectedPeriod);
      setStep("done");
      toast.success("eLNW-Bundle erfolgreich eingereicht");
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      if (errorObj.status === 503) {
        setError("TI-Gateway wird eingerichtet — Einreichung vorübergehend nicht verfügbar");
      } else {
        setError(errorObj.message ?? "Einreichung fehlgeschlagen");
      }
      setStep("confirm");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        {step !== "done" && (
          <button
            type="button"
            onClick={() => {
              if (step === "confirm") {
                setStep("select-period");
                setError(null);
              } else {
                router.back();
              }
            }}
            className="inline-flex items-center gap-2 min-h-[44px] min-w-[44px] text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 rounded"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Zurück</span>
          </button>
        )}
        <h1 className="text-h2 font-bold text-[var(--text-primary)]">Abrechnung einreichen</h1>
      </div>

      <div className="max-w-lg mx-auto">
        <div className="flex items-center justify-center gap-2 mb-8">
          {(["select-period", "confirm", "sending", "done"] as Step[]).map((s) => {
            const isActive = step === s;
            const isPast = ["done"].includes(step) && s !== "done";
            return (
              <div key={s} className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    isActive
                      ? "bg-[var(--brand-ink)] text-white"
                      : isPast
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {isPast ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : s === "sending" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    steps.indexOf(s) + 1
                  )}
                </div>
                {s !== "done" && <div className="w-8 h-0.5 bg-gray-200" />}
              </div>
            );
          })}
        </div>

        {step === "select-period" && (
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
              Abrechnungsperiode auswählen
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              Wählen Sie die Periode, für die Sie das eLNW-Bundle an die Kasse senden möchten.
            </p>
            <div className="space-y-2">
              {MOCK_PERIODS.map((period) => (
                <button
                  key={period.id}
                  type="button"
                  onClick={() => setSelectedPeriod(period.id)}
                  className={`w-full text-left px-4 py-3 rounded-lg border transition-colors min-h-[44px] ${
                    selectedPeriod === period.id
                      ? "border-[var(--brand-ink)] bg-[var(--brand-mist)]"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <span className="text-sm font-medium text-[var(--text-primary)]">
                    {period.label}
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => selectedPeriod && setStep("confirm")}
              disabled={!selectedPeriod}
              className="mt-6 w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 bg-[var(--brand-ink)] text-white font-medium rounded-lg hover:bg-[var(--brand-slate)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Weiter
            </button>
          </div>
        )}

        {step === "confirm" && (
          <div className="bg-white border border-gray-200 rounded-xl p-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
              Einreichung bestätigen
            </h2>
            <div className="p-4 bg-gray-50 rounded-lg mb-4">
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {MOCK_PERIODS.find((p) => p.id === selectedPeriod)?.label ?? selectedPeriod}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    eLNW-Bundle wird via KIM an die zuständige Kasse gesendet
                  </p>
                </div>
              </div>
            </div>
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg mb-4 text-sm text-red-700">
                {error}
              </div>
            )}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setStep("select-period");
                  setError(null);
                }}
                className="flex-1 min-h-[44px] px-4 py-2.5 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[var(--brand-ink)] text-white font-medium rounded-lg hover:bg-[var(--brand-slate)] transition-colors"
              >
                <Send className="h-4 w-4" />
                Einreichen
              </button>
            </div>
          </div>
        )}

        {step === "sending" && (
          <div className="flex flex-col items-center justify-center py-16 gap-4 text-center">
            <Loader2 className="h-12 w-12 text-[var(--brand-ink)] animate-spin" />
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              eLNW-Bundle wird eingereicht...
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Bitte warten Sie, während das Bundle via KIM an die Kasse gesendet wird.
            </p>
          </div>
        )}

        {step === "done" && (
          <div className="flex flex-col items-center justify-center py-16 gap-4 text-center bg-white border border-gray-200 rounded-xl p-8">
            <CheckCircle2 className="h-16 w-16 text-green-500" />
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Einreichung erfolgreich
            </h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-md">
              Das eLNW-Bundle für{" "}
              {MOCK_PERIODS.find((p) => p.id === selectedPeriod)?.label ?? selectedPeriod} wurde
              erfolgreich an die Kasse gesendet.
            </p>
            <button
              type="button"
              onClick={() => router.push("/abrechnung")}
              className="mt-4 inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-6 py-3 bg-[var(--brand-ink)] text-white font-medium rounded-lg hover:bg-[var(--brand-slate)] transition-colors"
            >
              Zur Abrechnung
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const steps: Step[] = ["select-period", "confirm", "sending", "done"];

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { IntakeMethodPicker } from "@/components/organisms/klienten/IntakeMethodPicker";
import { NfcIntakeFlow } from "@/components/organisms/klienten/NfcIntakeFlow";
import { QrIntakeFlow } from "@/components/organisms/klienten/QrIntakeFlow";
import { IntakeReviewForm } from "@/components/organisms/klienten/IntakeReviewForm";
import type {
  IntakeMethod,
  KlientIntakeDaten,
} from "@/components/organisms/klienten/types";

type WizardStep = "method_pick" | "nfc_scan" | "qr_scan" | "review" | "done";

export default function NeuerKlientPage() {
  const router = useRouter();
  const [step, setStep] = useState<WizardStep>("method_pick");
  const [method, setMethod] = useState<IntakeMethod | null>(null);
  const [intakeDaten, setIntakeDaten] = useState<KlientIntakeDaten>({});
  const [nfcSupported, setNfcSupported] = useState(false);

  useEffect(() => {
    setNfcSupported(typeof window !== "undefined" && "NDEFReader" in window);
  }, []);

  const handleMethodSelect = (m: IntakeMethod) => {
    setMethod(m);
    if (m === "manuell") {
      setIntakeDaten({});
      setStep("review");
    } else if (m === "nfc") {
      setStep("nfc_scan");
    } else {
      setStep("qr_scan");
    }
  };

  const handleScanData = (data: KlientIntakeDaten) => {
    setIntakeDaten(data);
    setStep("review");
  };

  const handleSuccess = () => {
    setStep("done");
  };

  const stepTitle: Record<WizardStep, string> = {
    method_pick: "Neuer Klient",
    nfc_scan: "NFC-Scan",
    qr_scan:
      method === "verordnung_qr"
        ? "Verordnung scannen"
        : "Medikationsplan scannen",
    review: "Daten prüfen",
    done: "Abgeschlossen",
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-4 flex items-center gap-3 sticky top-0 z-10">
        {step === "method_pick" ? (
          <Link
            href="/klienten"
            className="text-blue-600 flex items-center gap-1 text-sm font-medium py-1"
            aria-label="Zurück zu Klienten"
          >
            <ChevronLeftIcon className="w-4 h-4" />
            Klienten
          </Link>
        ) : step !== "done" ? (
          <button
            type="button"
            onClick={() => {
              if (step === "review") {
                if (method === "nfc") setStep("nfc_scan");
                else if (
                  method === "verordnung_qr" ||
                  method === "medikationsplan_qr"
                )
                  setStep("qr_scan");
                else setStep("method_pick");
              } else {
                setStep("method_pick");
              }
            }}
            className="text-blue-600 flex items-center gap-1 text-sm font-medium py-1"
            aria-label="Zurück"
          >
            <ChevronLeftIcon className="w-4 h-4" />
            Zurück
          </button>
        ) : null}
        <h1 className="text-base font-semibold text-gray-900">
          {stepTitle[step]}
        </h1>
      </header>

      <div className="max-w-lg mx-auto px-4 py-4">
        {step === "method_pick" && (
          <IntakeMethodPicker
            onSelect={handleMethodSelect}
            onClose={() => router.push("/klienten")}
            nfcSupported={nfcSupported}
          />
        )}

        {step === "nfc_scan" && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
            <NfcIntakeFlow
              onData={handleScanData}
              onFallback={() => {
                setMethod("manuell");
                setIntakeDaten({});
                setStep("review");
              }}
              onCancel={() => setStep("method_pick")}
            />
          </div>
        )}

        {step === "qr_scan" &&
          (method === "verordnung_qr" || method === "medikationsplan_qr") && (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <QrIntakeFlow
                mode={method}
                onData={handleScanData}
                onCancel={() => setStep("method_pick")}
              />
            </div>
          )}

        {step === "review" && method && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            {Object.keys(intakeDaten).length > 0 && method !== "manuell" && (
              <div className="flex items-center gap-2 mb-5 p-3 bg-green-50 rounded-xl border border-green-100">
                <CheckCircleIcon className="w-5 h-5 text-green-600 flex-shrink-0" />
                <p className="text-sm text-green-800">
                  Daten erfolgreich eingelesen — bitte prüfen und ergänzen
                </p>
              </div>
            )}
            <IntakeReviewForm
              method={method}
              initialData={intakeDaten}
              onSuccess={handleSuccess}
              onBack={() => {
                if (method === "nfc") setStep("nfc_scan");
                else if (
                  method === "verordnung_qr" ||
                  method === "medikationsplan_qr"
                )
                  setStep("qr_scan");
                else setStep("method_pick");
              }}
            />
          </div>
        )}

        {step === "done" && (
          <SuccessView
            onNewClient={() => {
              setStep("method_pick");
              setMethod(null);
              setIntakeDaten({});
            }}
          />
        )}
      </div>
    </main>
  );
}

function SuccessView({ onNewClient }: { onNewClient: () => void }) {
  return (
    <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 flex flex-col items-center gap-5 text-center mt-4">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
        <CheckIcon className="w-8 h-8 text-green-600" />
      </div>
      <div>
        <h2 className="text-xl font-bold text-gray-900">Klient angelegt</h2>
        <p className="text-gray-500 text-sm mt-1">
          Der neue Klient wurde erfolgreich gespeichert.
        </p>
      </div>
      <div className="flex flex-col w-full gap-3">
        <Link
          href="/klienten"
          className="w-full py-4 bg-blue-600 text-white font-semibold rounded-xl text-center active:scale-95 transition-transform"
        >
          Zur Klientenliste
        </Link>
        <button
          type="button"
          onClick={onNewClient}
          className="w-full py-3 text-gray-500 text-sm rounded-xl active:scale-95 transition-transform"
        >
          Weiteren Klienten anlegen
        </button>
      </div>
    </div>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function CheckCircleIcon({ className }: { className?: string }) {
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
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

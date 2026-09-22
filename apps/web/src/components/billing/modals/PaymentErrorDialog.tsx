"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { AlertTriangle, PhoneOff } from "lucide-react";
import { useState } from "react";

interface PaymentErrorDialogProps {
  open: boolean;
  onClose: () => void;
  failoverNumber?: string;
}

export function PaymentErrorDialog({
  open,
  onClose,
  failoverNumber = "+49 221 987 65 43",
}: PaymentErrorDialogProps) {
  const [selectedOption, setSelectedOption] = useState<"other" | "retry">("other");

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
      <div className="relative z-10 w-full max-w-[520px] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink">
            Zahlung fehlgeschlagen
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-[36px] h-[36px] flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-[6px] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
            aria-label="Schließen"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="space-y-5">
          <div className="rounded-[8px] bg-[#FEF2F2] border border-[#FECACA] p-[16px_20px]">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-[18px] h-[18px] text-[#B91C1C] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-[14px] font-semibold text-[#991B1B]">Zahlung abgelehnt</h3>
                <p className="text-[13px] leading-[1.4] text-[#7F1D1D] mt-1">
                  Deine Bank hat die Zahlung abgelehnt. Bitte versuche eine andere Zahlungsmethode
                  oder kontaktiere deine Bank.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[8px] bg-[#FEF2F2] border border-[#FECACA] p-[16px_20px]">
            <div className="flex items-start gap-3">
              <PhoneOff className="w-[18px] h-[18px] text-[#B91C1C] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-[14px] font-semibold text-[#991B1B]">
                  Auto-Aufladung pausiert
                </h3>
                <p className="text-[13px] leading-[1.4] text-[#7F1D1D] mt-1">
                  Die Auto-Aufladung ist pausiert, bis eine Zahlung gelingt. Unter 0 werden Anrufe
                  an die Ausfall-Nummer weitergeleitet: <strong>{failoverNumber}</strong>
                </p>
              </div>
            </div>
          </div>

          <section>
            <label
              htmlFor="error-options"
              className="text-[13px] font-medium text-brand-ink mb-2 block"
            >
              Wie möchtest du fortfahren?
            </label>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setSelectedOption("other")}
                className={`w-full h-[36px] rounded-[6px] text-[13px] font-medium px-3 text-left flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
                  selectedOption === "other"
                    ? "bg-brand-ink text-white"
                    : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
                }`}
              >
                <span>Andere Zahlungsmethode verwenden</span>
                {selectedOption === "other" && (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSelectedOption("retry")}
                className={`w-full h-[36px] rounded-[6px] text-[13px] font-medium px-3 text-left flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
                  selectedOption === "retry"
                    ? "bg-brand-ink text-white"
                    : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
                }`}
              >
                <span>Erneut versuchen mit Visa .... 0921</span>
                {selectedOption === "retry" && (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            </div>
          </section>
        </div>

        <div className="flex justify-end gap-2 pt-4 mt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-[36px] px-4 text-[13px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[6px] hover:bg-[#F5F7FA] transition-colors"
          >
            Später
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-[36px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors flex items-center gap-1.5"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            Mit Visa .... 0921 aufladen
          </button>
        </div>
      </div>
    </div>
  );
}

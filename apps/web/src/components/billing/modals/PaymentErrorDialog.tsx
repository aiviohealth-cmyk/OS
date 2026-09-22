"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { AlertTriangle, PhoneOff, Check, Lock, X } from "lucide-react";
import { useState, useEffect, useCallback } from "react";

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

  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (open) {
      document.addEventListener("keydown", handleEscape);
      return () => document.removeEventListener("keydown", handleEscape);
    }
  }, [open, handleEscape]);

  if (!open) return null;

  const errorBox = (
    <div className="rounded-[8px] bg-[#FEF2F2] border border-[#FECACA] p-[16px_20px]">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-[18px] h-[18px] text-[#B91C1C] shrink-0 mt-0.5" />
        <div>
          <h3 className="text-[14px] font-semibold text-[#991B1B]">Zahlung abgelehnt</h3>
          <p className="text-[13px] leading-[1.4] text-[#7F1D1D] mt-1">
            Deine Bank hat die Zahlung abgelehnt. Bitte versuche eine andere Zahlungsmethode oder
            kontaktiere deine Bank.
          </p>
        </div>
      </div>
    </div>
  );

  const failoverBox = (
    <div className="rounded-[8px] bg-[#FEF2F2] border border-[#FECACA] p-[16px_20px]">
      <div className="flex items-start gap-3">
        <PhoneOff className="w-[18px] h-[18px] text-[#B91C1C] shrink-0 mt-0.5" />
        <div>
          <h3 className="text-[14px] font-semibold text-[#991B1B]">Auto-Aufladung pausiert</h3>
          <p className="text-[13px] leading-[1.4] text-[#7F1D1D] mt-1">
            Die Auto-Aufladung ist pausiert, bis eine Zahlung gelingt. Unter 0 werden Anrufe an die
            Ausfall-Nummer weitergeleitet: <strong>{failoverNumber}</strong>
          </p>
        </div>
      </div>
    </div>
  );

  const formContent = (
    <div className="space-y-5">
      {errorBox}
      {failoverBox}

      <div>
        <h3 className="text-[14px] font-semibold text-[#991B1B] mb-1">Betrag</h3>
        <p className="text-[20px] font-semibold text-brand-ink">300,00 €</p>
      </div>

      <section>
        <span className="text-[13px] font-medium text-brand-ink mb-2 block">
          Wie möchtest du fortfahren?
        </span>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setSelectedOption("other")}
            className={`w-full h-[36px] max-md:h-[44px] rounded-[6px] text-[13px] font-medium px-3 text-left flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
              selectedOption === "other"
                ? "bg-brand-ink text-white"
                : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
            }`}
          >
            <span>Andere Zahlungsmethode verwenden</span>
            {selectedOption === "other" && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => setSelectedOption("retry")}
            className={`w-full h-[36px] max-md:h-[44px] rounded-[6px] text-[13px] font-medium px-3 text-left flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
              selectedOption === "retry"
                ? "bg-brand-ink text-white"
                : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
            }`}
          >
            <span>Erneut versuchen mit Visa .... 0921</span>
            {selectedOption === "retry" && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>
        </div>
      </section>
    </div>
  );

  const footerContent = (
    <div className="flex justify-end gap-2 pt-4 mt-1 max-md:pt-4 max-md:mt-0">
      <button
        type="button"
        onClick={onClose}
        className="h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[6px] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
      >
        Später
      </button>
      <button
        type="button"
        onClick={onClose}
        className="h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
      >
        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
        Mit Visa .... 0921 aufladen
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <div className="fixed inset-0 z-50 items-center justify-center p-4 max-md:hidden flex">
        <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
        <div // biome-ignore lint/a11y/useSemanticElements: div with role=dialog needed for flex layout
          className="relative z-10 w-full max-w-[520px] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Zahlung fehlgeschlagen"
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink">
              Zahlung fehlgeschlagen
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="w-[36px] h-[36px] max-md:w-[44px] max-md:h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-[6px] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
              aria-label="Schließen"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          {formContent}
          {footerContent}
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <div className="fixed inset-0 z-50 max-md:flex md:hidden flex-col justify-end">
        <div
          className="fixed inset-0 bg-[rgba(10,10,15,.4)]"
          onClick={onClose}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
          }}
          aria-hidden="true"
        />
        <div // biome-ignore lint/a11y/useSemanticElements: div with role=dialog needed for flex layout
          className="relative bg-white rounded-t-[20px] shadow-[0_-8px_32px_rgba(10,10,15,.16)] flex flex-col max-h-[85vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Zahlung fehlgeschlagen"
        >
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-9 h-1 rounded-full bg-[#D1D5DB]" />
          </div>

          <div className="px-5 pb-3 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <h2 className="text-[18px] font-semibold text-[#0A0A0F]">Zahlung fehlgeschlagen</h2>
              <button
                type="button"
                onClick={onClose}
                className="w-[44px] h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-[6px] hover:bg-[#F5F7FA] transition-colors"
                aria-label="Schließen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {errorBox}
            {failoverBox}

            <div>
              <h3 className="text-[14px] font-semibold text-[#991B1B] mb-1">Betrag</h3>
              <p className="text-[20px] font-semibold text-brand-ink">300,00 €</p>
            </div>

            <section>
              <span className="text-[13px] font-medium text-brand-ink mb-2 block">
                Wie möchtest du fortfahren?
              </span>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setSelectedOption("other")}
                  className={`w-full h-[44px] rounded-[6px] text-[13px] font-medium px-3 text-left flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
                    selectedOption === "other"
                      ? "bg-brand-ink text-white"
                      : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
                  }`}
                >
                  <span>Andere Zahlungsmethode verwenden</span>
                  {selectedOption === "other" && (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOption("retry")}
                  className={`w-full h-[44px] rounded-[6px] text-[13px] font-medium px-3 text-left flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
                    selectedOption === "retry"
                      ? "bg-brand-ink text-white"
                      : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
                  }`}
                >
                  <span>Erneut versuchen mit Visa .... 0921</span>
                  {selectedOption === "retry" && (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </section>
          </div>

          <div className="px-5 py-4 border-t border-[#E5E7EB] grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-[44px] text-[14px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px]"
            >
              Später
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-[48px] text-[14px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center justify-center gap-1.5"
            >
              <Lock className="w-4 h-4" />
              Mit Visa .... 0921 aufladen
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

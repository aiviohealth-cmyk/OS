"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { Checkbox } from "@/components/ui/Checkbox";
import { Lock, ShieldCheck, Check, X } from "lucide-react";
import { useState, useEffect, useCallback } from "react";

interface SavedMethod {
  id: string;
  label: string;
}

const SAVED_METHODS: SavedMethod[] = [
  { id: "visa", label: "Visa .... 0921" },
  { id: "sepa", label: "SEPA · DE89 3704 0044 0532 0130 00" },
];

interface PaymentMethodDialogProps {
  open: boolean;
  onClose: () => void;
}

export function PaymentMethodDialog({ open, onClose }: PaymentMethodDialogProps) {
  const [selectedMethod, setSelectedMethod] = useState("sepa");
  const [iban, setIban] = useState("DE89 3704 0044 0532 0130 00");
  const [accountHolder, setAccountHolder] = useState("Michael Wagner");
  const [email, setEmail] = useState("m.wagner@pflegedienst.de");
  const [mandateAccepted, setMandateAccepted] = useState(true);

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

  const formContent = (
    <div className="space-y-5">
      <section>
        <span className="text-[13px] font-medium text-brand-ink mb-2 block">
          Gespeicherte Zahlungsmethoden
        </span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {SAVED_METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedMethod(m.id)}
              className={`w-full h-[36px] max-md:h-[44px] rounded-[6px] text-[13px] font-medium px-3 text-left flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
                selectedMethod === m.id
                  ? "bg-brand-ink text-white"
                  : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
              }`}
            >
              <span>{m.label}</span>
              {selectedMethod === m.id && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="payment-holder"
              className="text-[13px] font-medium text-brand-ink mb-1 block"
            >
              Kontoinhaber:in
            </label>
            <input
              id="payment-holder"
              type="text"
              value={accountHolder}
              onChange={(e) => setAccountHolder(e.target.value)}
              placeholder="Max Mustermann"
              className="w-full h-[36px] max-md:h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
            />
          </div>
          <div>
            <label
              htmlFor="payment-email"
              className="text-[13px] font-medium text-brand-ink mb-1 block"
            >
              E-Mail für Belege
            </label>
            <input
              id="payment-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.de"
              className="w-full h-[36px] max-md:h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
            />
          </div>
        </div>
        <div>
          <label
            htmlFor="payment-iban"
            className="text-[13px] font-medium text-brand-ink mb-1 block"
          >
            IBAN
          </label>
          <input
            id="payment-iban"
            type="text"
            value={iban}
            onChange={(e) => setIban(e.target.value)}
            placeholder="DE12 3456 7890 1234 5678 90"
            className="w-full h-[36px] max-md:h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
          />
        </div>
      </section>

      <div className="rounded-[6px] bg-[#F5F7FA] p-3 flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 text-gray-500 mt-0.5 shrink-0" />
        <p className="text-[12px] text-gray-500 leading-[1.45]">
          Verschlüsselt · Zahlungsdaten werden nie bei Orai gespeichert.
        </p>
      </div>

      <div>
        <Checkbox
          checked={mandateAccepted}
          onCheckedChange={setMandateAccepted}
          label="Ich ermächtige Orai care, Zahlungen von meinem Konto einzuziehen."
        />
      </div>
    </div>
  );

  const footerContent = (
    <div className="flex justify-end gap-2 pt-4 mt-1 max-md:pt-4 max-md:mt-0">
      <button
        type="button"
        onClick={onClose}
        className="h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[6px] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
      >
        Abbrechen
      </button>
      <button
        type="button"
        onClick={onClose}
        disabled={!mandateAccepted}
        className="h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
      >
        <Lock className="w-3.5 h-3.5" />
        Zahlungsmethode speichern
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
          aria-label="Zahlungsmethode"
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink">
              Zahlungsmethode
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
          aria-label="Zahlungsmethode"
        >
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-9 h-1 rounded-full bg-[#D1D5DB]" />
          </div>

          <div className="px-5 pb-3 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <h2 className="text-[18px] font-semibold text-[#0A0A0F]">Zahlungsmethode</h2>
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
            <section>
              <span className="text-[13px] font-medium text-brand-ink mb-2 block">
                Gespeicherte Zahlungsmethoden
              </span>
              <div className="grid grid-cols-1 gap-2">
                {SAVED_METHODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMethod(m.id)}
                    className={`w-full h-[44px] rounded-[6px] text-[13px] font-medium px-3 text-left flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
                      selectedMethod === m.id
                        ? "bg-brand-ink text-white"
                        : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
                    }`}
                  >
                    <span>{m.label}</span>
                    {selectedMethod === m.id && (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            </section>

            <div>
              <label
                htmlFor="mobile-payment-holder"
                className="text-[13px] font-medium text-brand-ink mb-1 block"
              >
                Kontoinhaber:in
              </label>
              <input
                id="mobile-payment-holder"
                type="text"
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                placeholder="Max Mustermann"
                className="w-full h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              />
            </div>
            <div>
              <label
                htmlFor="mobile-payment-email"
                className="text-[13px] font-medium text-brand-ink mb-1 block"
              >
                E-Mail für Belege
              </label>
              <input
                id="mobile-payment-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.de"
                className="w-full h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              />
            </div>
            <div>
              <label
                htmlFor="mobile-payment-iban"
                className="text-[13px] font-medium text-brand-ink mb-1 block"
              >
                IBAN
              </label>
              <input
                id="mobile-payment-iban"
                type="text"
                value={iban}
                onChange={(e) => setIban(e.target.value)}
                placeholder="DE12 3456 7890 1234 5678 90"
                className="w-full h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              />
            </div>

            <div className="rounded-[6px] bg-[#F5F7FA] p-3 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-gray-500 mt-0.5 shrink-0" />
              <p className="text-[12px] text-gray-500 leading-[1.45]">
                Verschlüsselt · Zahlungsdaten werden nie bei Orai gespeichert.
              </p>
            </div>

            <div>
              <Checkbox
                checked={mandateAccepted}
                onCheckedChange={setMandateAccepted}
                label="Ich ermächtige Orai care, Zahlungen von meinem Konto einzuziehen."
              />
            </div>
          </div>

          <div className="px-5 py-4 border-t border-[#E5E7EB] grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-[44px] text-[14px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px]"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={!mandateAccepted}
              className="h-[48px] text-[14px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Lock className="w-4 h-4" />
              Zahlungsmethode speichern
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

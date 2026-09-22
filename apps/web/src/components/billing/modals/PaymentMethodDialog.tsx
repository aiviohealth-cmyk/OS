"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { Checkbox } from "@/components/ui/Checkbox";
import { Lock, ShieldCheck } from "lucide-react";
import { useState } from "react";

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

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
      <div className="relative z-10 w-full max-w-[520px] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink">
            Zahlungsmethode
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
          <section>
            <label
              htmlFor="payment-methods"
              className="text-[13px] font-medium text-brand-ink mb-1 block"
            >
              Gespeicherte Zahlungsmethoden
            </label>
            <div className="space-y-2">
              {SAVED_METHODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMethod(m.id)}
                  className={`w-full h-[36px] rounded-[6px] text-[13px] font-medium px-3 text-left flex items-center justify-between transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
                    selectedMethod === m.id
                      ? "bg-brand-ink text-white"
                      : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
                  }`}
                >
                  <span>{m.label}</span>
                  {selectedMethod === m.id && (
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
              ))}
            </div>
          </section>

          <section className="space-y-3">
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
                className="w-full h-[36px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              />
            </div>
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
                className="w-full h-[36px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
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
                className="w-full h-[36px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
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

        <div className="flex justify-end gap-2 pt-4 mt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-[36px] px-4 text-[13px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[6px] hover:bg-[#F5F7FA] transition-colors"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={onClose}
            disabled={!mandateAccepted}
            className="h-[36px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Lock className="w-3.5 h-3.5" />
            Zahlungsmethode speichern
          </button>
        </div>
      </div>
    </div>
  );
}

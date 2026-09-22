"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { Lock, CheckCircle } from "lucide-react";
import { useState } from "react";

const PRESETS = [100, 300, 500, 1000];

interface TopUpDialogProps {
  open: boolean;
  onClose: () => void;
}

type ViewState = "form" | "3d-secure" | "success";

export function TopUpDialog({ open, onClose }: TopUpDialogProps) {
  const [amount, setAmount] = useState(300);
  const [iban, setIban] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [email, setEmail] = useState("");
  const [view, setView] = useState<ViewState>("form");

  if (!open) return null;

  const handlePay = () => {
    setView("3d-secure");
  };

  if (view === "3d-secure") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
        <div className="relative z-10 w-full max-w-[520px] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] p-6">
          <div className="flex flex-col items-center py-8 text-center">
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-5">
              <Lock className="w-5 h-5 text-brand-ink" />
            </div>
            <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink mb-1">
              Bank bestätigt Zahlung
            </h2>
            <p className="text-[13px] text-gray-500 leading-[1.45] mt-1 max-w-[360px]">
              Deine Bank bestätigt die Zahlung ... Ein Fenster deiner Bank ist geöffnet. Bestätige
              dort mit TAN oder App.
            </p>
            <div className="mt-6">
              <div className="w-6 h-6 border-2 border-brand-ink border-t-transparent rounded-full animate-spin" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (view === "success") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
        <div className="relative z-10 w-full max-w-[520px] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] p-6">
          <div className="flex flex-col items-center py-8 text-center">
            <div className="w-12 h-12 rounded-full bg-[#D1FAE5] flex items-center justify-center mb-5">
              <CheckCircle className="w-5 h-5 text-[#047857]" />
            </div>
            <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink mb-1">
              {amount.toFixed(2).replace(".", ",")} aufgeladen
            </h2>
            <p className="text-[13px] text-gray-500 leading-[1.45] mt-1">
              Dein neues Guthaben wird in Kürze angezeigt.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 h-[36px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors"
            >
              Schließen
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
      <div className="relative z-10 w-full max-w-[520px] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink">
            Guthaben aufladen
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
              htmlFor="topup-amount"
              className="text-[13px] font-medium text-brand-ink mb-1 block"
            >
              Betrag
            </label>
            <div className="grid grid-cols-4 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setAmount(p)}
                  className={`h-[36px] rounded-[6px] text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
                    amount === p
                      ? "bg-brand-ink text-white"
                      : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
                  }`}
                >
                  {p.toFixed(0).replace(".", ",")}
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <div>
              <label
                htmlFor="topup-iban"
                className="text-[13px] font-medium text-brand-ink mb-1 block"
              >
                IBAN
              </label>
              <input
                id="topup-iban"
                type="text"
                value={iban}
                onChange={(e) => setIban(e.target.value)}
                placeholder="DE12 3456 7890 1234 5678 90"
                className="w-full h-[36px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              />
            </div>
            <div>
              <label
                htmlFor="topup-holder"
                className="text-[13px] font-medium text-brand-ink mb-1 block"
              >
                Kontoinhaber:in
              </label>
              <input
                id="topup-holder"
                type="text"
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                placeholder="Max Mustermann"
                className="w-full h-[36px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              />
            </div>
            <div>
              <label
                htmlFor="topup-email"
                className="text-[13px] font-medium text-brand-ink mb-1 block"
              >
                E-Mail für Belege
              </label>
              <input
                id="topup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.de"
                className="w-full h-[36px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              />
            </div>
          </section>

          <div className="text-[13px] text-gray-500 font-medium">
            Neues Guthaben:{" "}
            <span className="text-brand-ink">{amount.toFixed(2).replace(".", ",")} €</span>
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
            onClick={handlePay}
            className="h-[36px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors flex items-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" />
            {amount.toFixed(2).replace(".", ",")} aufladen
          </button>
        </div>
      </div>
    </div>
  );
}

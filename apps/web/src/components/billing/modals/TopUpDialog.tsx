"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { Lock, CheckCircle, X } from "lucide-react";
import { useState, useEffect, useCallback } from "react";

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

  const handlePay = () => {
    setView("3d-secure");
  };

  const renderHeader = (title: string) => (
    <div className="flex items-center justify-between mb-5">
      <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink">{title}</h2>
      <button
        type="button"
        onClick={onClose}
        className="w-[36px] h-[36px] max-md:w-[44px] max-md:h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-[6px] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
        aria-label="Schließen"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );

  const renderFooter = (
    cancelLabel: string,
    actionLabel: string,
    onAction: () => void,
    actionDisabled?: boolean
  ) => (
    <div className="flex justify-end gap-2 pt-4 mt-1 max-md:pt-4 max-md:mt-0">
      <button
        type="button"
        onClick={onClose}
        className="h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[6px] hover:bg-[#F5F7FA] transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
      >
        {cancelLabel}
      </button>
      <button
        type="button"
        onClick={onAction}
        disabled={actionDisabled}
        className="h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
      >
        <Lock className="w-3.5 h-3.5" />
        {actionLabel}
      </button>
    </div>
  );

  const renderFormContent = () => (
    <>
      <div className="space-y-5">
        <section>
          <span className="text-[13px] font-medium text-brand-ink mb-1 block">Betrag</span>
          <div className="grid grid-cols-4 max-md:grid-cols-2 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(p)}
                className={`h-[36px] max-md:h-[48px] rounded-[6px] text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
                  amount === p
                    ? "bg-brand-ink text-white"
                    : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
                }`}
                aria-label={`${p} Euro`}
              >
                {p.toFixed(0).replace(".", ",")} €
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                className="w-full h-[36px] max-md:h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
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
                className="w-full h-[36px] max-md:h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              />
            </div>
          </div>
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
              className="w-full h-[36px] max-md:h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
            />
          </div>
          <div>
            <span className="text-[13px] font-medium text-brand-ink mb-1 block">
              Zahlungsmethode
            </span>
            <div className="h-[36px] max-md:h-[44px] rounded-[6px] border border-gray-200 bg-gray-50 flex items-center px-3 text-[13px] text-gray-500">
              SEPA-Lastschrift · DE89 3704 0044 0532 0130 00
            </div>
          </div>
        </section>

        <div className="text-[13px] text-gray-500 font-medium">
          Neues Guthaben:{" "}
          <span className="text-[#047857]">{amount.toFixed(2).replace(".", ",")} €</span>
        </div>
      </div>

      {renderFooter("Abbrechen", `${amount.toFixed(2).replace(".", ",")} aufladen`, handlePay)}
    </>
  );

  const render3dSecure = () => (
    <div className="flex flex-col items-center py-8 text-center">
      <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mb-5">
        <Lock className="w-5 h-5 text-brand-ink" />
      </div>
      <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink mb-1">
        Bank bestätigt Zahlung
      </h2>
      <p className="text-[13px] text-gray-500 leading-[1.45] mt-1 max-w-[360px]">
        Deine Bank bestätigt die Zahlung ... Ein Fenster deiner Bank ist geöffnet. Bestätige dort
        mit TAN oder App.
      </p>
      <div className="mt-6">
        <div className="w-6 h-6 border-2 border-brand-ink border-t-transparent rounded-full animate-spin" />
      </div>
    </div>
  );

  const renderSuccess = () => (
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
        className="mt-6 h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
      >
        Schließen
      </button>
    </div>
  );

  if (view === "3d-secure") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
        <div // biome-ignore lint/a11y/useSemanticElements: div with role=dialog needed for flex layout
          className="relative z-10 w-full max-w-[520px] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Bank bestätigt Zahlung"
        >
          {render3dSecure()}
        </div>
      </div>
    );
  }

  if (view === "success") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
        <div // biome-ignore lint/a11y/useSemanticElements: div with role=dialog needed for flex layout
          className="relative z-10 w-full max-w-[520px] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Aufladung erfolgreich"
        >
          {renderSuccess()}
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Desktop */}
      <div className="fixed inset-0 z-50 items-center justify-center p-4 max-md:hidden flex">
        <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
        <div // biome-ignore lint/a11y/useSemanticElements: div with role=dialog needed for flex layout
          className="relative z-10 w-full max-w-[520px] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Guthaben aufladen"
        >
          {renderHeader("Guthaben aufladen")}
          {renderFormContent()}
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
          aria-label="Guthaben aufladen"
        >
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-9 h-1 rounded-full bg-[#D1D5DB]" />
          </div>

          <div className="px-5 pb-3 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <h2 className="text-[18px] font-semibold text-[#0A0A0F]">Guthaben aufladen</h2>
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
              <span className="text-[13px] font-medium text-brand-ink mb-1 block">Betrag</span>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setAmount(p)}
                    className={`h-[48px] rounded-[6px] text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)] ${
                      amount === p
                        ? "bg-brand-ink text-white"
                        : "bg-white text-brand-ink border border-gray-300 hover:border-brand-ink"
                    }`}
                    aria-label={`${p} Euro`}
                  >
                    {p.toFixed(0).replace(".", ",")} €
                  </button>
                ))}
              </div>
            </section>

            <div>
              <label
                htmlFor="mobile-topup-holder"
                className="text-[13px] font-medium text-brand-ink mb-1 block"
              >
                Kontoinhaber:in
              </label>
              <input
                id="mobile-topup-holder"
                type="text"
                value={accountHolder}
                onChange={(e) => setAccountHolder(e.target.value)}
                placeholder="Max Mustermann"
                className="w-full h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              />
            </div>
            <div>
              <label
                htmlFor="mobile-topup-email"
                className="text-[13px] font-medium text-brand-ink mb-1 block"
              >
                E-Mail für Belege
              </label>
              <input
                id="mobile-topup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@domain.de"
                className="w-full h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              />
            </div>
            <div>
              <label
                htmlFor="mobile-topup-iban"
                className="text-[13px] font-medium text-brand-ink mb-1 block"
              >
                IBAN
              </label>
              <input
                id="mobile-topup-iban"
                type="text"
                value={iban}
                onChange={(e) => setIban(e.target.value)}
                placeholder="DE12 3456 7890 1234 5678 90"
                className="w-full h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink placeholder:text-gray-400 focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              />
            </div>
            <div>
              <span className="text-[13px] font-medium text-brand-ink mb-1 block">
                Zahlungsmethode
              </span>
              <div className="h-[44px] rounded-[6px] border border-gray-200 bg-gray-50 flex items-center px-3 text-[13px] text-gray-500">
                SEPA-Lastschrift · DE89 3704 0044 0532 0130 00
              </div>
            </div>

            <div className="text-[13px] text-gray-500 font-medium">
              Neues Guthaben:{" "}
              <span className="text-[#047857]">{amount.toFixed(2).replace(".", ",")} €</span>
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
              onClick={handlePay}
              className="h-[48px] text-[14px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center justify-center gap-1.5"
            >
              <Lock className="w-4 h-4" />
              {amount.toFixed(2).replace(".", ",")} aufladen
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

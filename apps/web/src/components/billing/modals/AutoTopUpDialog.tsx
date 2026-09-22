"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { Checkbox } from "@/components/ui/Checkbox";
import { Lock, X } from "lucide-react";
import { useState, useEffect, useCallback } from "react";

const THRESHOLD_OPTIONS = [20, 50, 100, 200];
const AMOUNT_OPTIONS = [100, 200, 300, 500, 1000];

interface AutoTopUpDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AutoTopUpDialog({ open, onClose }: AutoTopUpDialogProps) {
  const [enabled, setEnabled] = useState(true);
  const [threshold, setThreshold] = useState(100);
  const [topUpAmount, setTopUpAmount] = useState(300);
  const [mandateAccepted, setMandateAccepted] = useState(false);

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

  const handleSave = () => {
    onClose();
  };

  const formContent = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-brand-ink">Auto-Aufladung aktiv</span>
        <ToggleSwitch checked={enabled} onCheckedChange={setEnabled} />
      </div>

      {enabled && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="autotopup-threshold"
                className="text-[13px] font-medium text-brand-ink mb-1 block"
              >
                Aufladen bei Guthaben unter
              </label>
              <select
                id="autotopup-threshold"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full h-[36px] max-md:h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              >
                {THRESHOLD_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t} €
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="autotopup-amount"
                className="text-[13px] font-medium text-brand-ink mb-1 block"
              >
                Aufladebetrag
              </label>
              <select
                id="autotopup-amount"
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(Number(e.target.value))}
                className="w-full h-[36px] max-md:h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
              >
                {AMOUNT_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a} €
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="text-[13px] font-medium text-brand-ink mb-1 block">
              Zahlungsmethode
            </span>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-[36px] max-md:h-[44px] rounded-[6px] border border-gray-200 bg-gray-50 flex items-center px-3 text-[13px] text-gray-500">
                SEPA-Lastschrift · DE89 3704 0044 0532 0130 00
              </div>
              <button
                type="button"
                className="h-[36px] max-md:h-[44px] px-3 text-[13px] font-medium text-brand-ink bg-white border border-gray-300 rounded-[6px] hover:bg-[#F5F7FA] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
              >
                Ändern
              </button>
            </div>
          </div>

          <div>
            <Checkbox
              checked={mandateAccepted}
              onCheckedChange={setMandateAccepted}
              label="Ich ermächtige Orai care, Zahlungen von meinem Konto einzuziehen. Mir ist klar, dass mein Konto belastet wird, sobald das Guthaben unter die Schwelle fällt."
            />
          </div>

          <div className="rounded-[6px] bg-[#F5F7FA] p-3 text-[12px] text-gray-500 leading-[1.45]">
            Mit der Aktivierung der Auto-Aufladung erteilst du Orai care ein
            SEPA-Lastschrift-Mandat. Du kannst die Einzugsermächtigung jederzeit widerrufen.
          </div>
        </>
      )}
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
        onClick={handleSave}
        disabled={enabled && !mandateAccepted}
        className="h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]"
      >
        <Lock className="w-3.5 h-3.5" />
        Auto-Aufladung speichern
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
          aria-label="Auto-Aufladung"
        >
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink">
              Auto-Aufladung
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
          aria-label="Auto-Aufladung"
        >
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-9 h-1 rounded-full bg-[#D1D5DB]" />
          </div>

          <div className="px-5 pb-3 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <h2 className="text-[18px] font-semibold text-[#0A0A0F]">Auto-Aufladung</h2>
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
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-brand-ink">Auto-Aufladung aktiv</span>
              <ToggleSwitch checked={enabled} onCheckedChange={setEnabled} />
            </div>

            {enabled && (
              <>
                <div>
                  <label
                    htmlFor="mobile-autotopup-threshold"
                    className="text-[13px] font-medium text-brand-ink mb-1 block"
                  >
                    Aufladen bei Guthaben unter
                  </label>
                  <select
                    id="mobile-autotopup-threshold"
                    value={threshold}
                    onChange={(e) => setThreshold(Number(e.target.value))}
                    className="w-full h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
                  >
                    {THRESHOLD_OPTIONS.map((t) => (
                      <option key={t} value={t}>
                        {t} €
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="mobile-autotopup-amount"
                    className="text-[13px] font-medium text-brand-ink mb-1 block"
                  >
                    Aufladebetrag
                  </label>
                  <select
                    id="mobile-autotopup-amount"
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(Number(e.target.value))}
                    className="w-full h-[44px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
                  >
                    {AMOUNT_OPTIONS.map((a) => (
                      <option key={a} value={a}>
                        {a} €
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="text-[13px] font-medium text-brand-ink mb-1 block">
                    Zahlungsmethode
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-[44px] rounded-[6px] border border-gray-200 bg-gray-50 flex items-center px-3 text-[13px] text-gray-500">
                      SEPA-Lastschrift · DE89 3704 0044 0532 0130 00
                    </div>
                    <button
                      type="button"
                      className="h-[44px] px-3 text-[13px] font-medium text-brand-ink bg-white border border-gray-300 rounded-[6px] hover:bg-[#F5F7FA] transition-colors whitespace-nowrap"
                    >
                      Ändern
                    </button>
                  </div>
                </div>

                <div>
                  <Checkbox
                    checked={mandateAccepted}
                    onCheckedChange={setMandateAccepted}
                    label="Ich ermächtige Orai care, Zahlungen von meinem Konto einzuziehen. Mir ist klar, dass mein Konto belastet wird, sobald das Guthaben unter die Schwelle fällt."
                  />
                </div>

                <div className="rounded-[6px] bg-[#F5F7FA] p-3 text-[12px] text-gray-500 leading-[1.45]">
                  Mit der Aktivierung der Auto-Aufladung erteilst du Orai care ein
                  SEPA-Lastschrift-Mandat. Du kannst die Einzugsermächtigung jederzeit widerrufen.
                </div>
              </>
            )}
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
              onClick={handleSave}
              disabled={enabled && !mandateAccepted}
              className="h-[48px] text-[14px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Lock className="w-4 h-4" />
              Auto-Aufladung speichern
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

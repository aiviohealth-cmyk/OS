"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { Checkbox } from "@/components/ui/Checkbox";
import { Lock } from "lucide-react";
import { useState } from "react";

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

  if (!open) return null;

  const handleSave = () => {
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
      <div className="relative z-10 w-full max-w-[520px] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink">Auto-Aufladung</h2>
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
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-brand-ink">Auto-Aufladung aktiv</span>
            <ToggleSwitch checked={enabled} onCheckedChange={setEnabled} />
          </div>

          {enabled && (
            <>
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
                  className="w-full h-[36px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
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
                  className="w-full h-[36px] rounded-[6px] border border-gray-300 bg-white px-3 text-[13px] text-brand-ink focus:outline-none focus:border-brand-ink focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)]"
                >
                  {AMOUNT_OPTIONS.map((a) => (
                    <option key={a} value={a}>
                      {a} €
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="autotopup-method"
                  className="text-[13px] font-medium text-brand-ink mb-1 block"
                >
                  Zahlungsmethode
                </label>
                <div className="h-[36px] rounded-[6px] border border-gray-200 bg-gray-50 flex items-center px-3 text-[13px] text-gray-500">
                  SEPA-Lastschrift · DE89 3704 0044 0532 0130 00
                </div>
              </div>

              <div>
                <Checkbox
                  checked={mandateAccepted}
                  onCheckedChange={setMandateAccepted}
                  label="Ich ermächtige Orai care, Zahlungen von meinem Konto einzuziehen. Mir ist klar, dass mein Konto belastet wird, sobald das Guthaben unter die Schwelle fällt."
                />
              </div>
            </>
          )}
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
            onClick={handleSave}
            disabled={enabled && !mandateAccepted}
            className="h-[36px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Lock className="w-3.5 h-3.5" />
            Auto-Aufladung speichern
          </button>
        </div>
      </div>
    </div>
  );
}

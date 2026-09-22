"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { Checkbox } from "@/components/ui/Checkbox";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { X, Clock, Calendar } from "lucide-react";
import { useState } from "react";

interface TarifwechselModalProps {
  open: boolean;
  onClose: () => void;
}

const TARIFFS = [
  {
    id: "basis",
    name: "Basis",
    priceLabel: "0 %",
    priceSuffix: "Aufschlag",
    description: "Basispaket ohne Aufpreis",
  },
  {
    id: "smart",
    name: "Smart",
    priceLabel: "30 %",
    priceSuffix: "+ 200 €",
    description: "Erweiterte Funktionen",
  },
  {
    id: "pro",
    name: "Pro",
    priceLabel: "60 %",
    priceSuffix: "+ 400 €",
    description: "Alle Funktionen inkl. Premium-Support",
  },
] as const;

type TariffId = (typeof TARIFFS)[number]["id"];
type SwitchTiming = "now" | "date";

export function TarifwechselModal({ open, onClose }: TarifwechselModalProps) {
  const [selectedTariff, setSelectedTariff] = useState<TariffId>("basis");
  const [timing, setTiming] = useState<SwitchTiming>("now");
  const [switchDate, setSwitchDate] = useState<Date | null>(null);
  const [commit24Months, setCommit24Months] = useState(false);

  if (!open) return null;

  const canSubmit = timing === "now" || (timing === "date" && switchDate);

  const handleSubmit = () => {
    if (!canSubmit) return;
    // API call would go here
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <BackdropOverlay onClick={onClose} className="bg-black/40" />
      <div className="relative z-10 w-full max-w-[560px] rounded-xl bg-white dark:bg-gray-800 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Tarifwechsel</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors rounded-full p-1"
            aria-label="Schließen"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-6">
          {/* Tariff Selection */}
          <fieldset>
            <legend className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
              Neuer Tarif
            </legend>
            <div className="grid grid-cols-3 gap-3">
              {TARIFFS.map((tariff) => {
                const isSelected = selectedTariff === tariff.id;
                return (
                  <label
                    key={tariff.id}
                    className={[
                      "relative flex flex-col items-center gap-1 rounded-[10px] border-2 p-4 cursor-pointer transition-all",
                      isSelected
                        ? "border-brand-ink bg-brand-mist"
                        : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 hover:border-gray-300 dark:hover:border-gray-500",
                    ].join(" ")}
                  >
                    <input
                      type="radio"
                      name="tariff"
                      value={tariff.id}
                      checked={isSelected}
                      onChange={() => setSelectedTariff(tariff.id)}
                      className="sr-only"
                    />
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      {tariff.name}
                    </span>
                    <span className="text-xl font-bold text-brand-ink dark:text-white">
                      {tariff.priceLabel}
                    </span>
                    <span className="text-xs text-gray-500">{tariff.priceSuffix}</span>
                    <span className="text-[11px] text-gray-400 text-center leading-tight mt-1">
                      {tariff.description}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Timing Selection */}
          <fieldset>
            <legend className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
              Wechselzeitpunkt
            </legend>
            <div className="grid grid-cols-2 gap-3">
              <label
                className={[
                  "flex items-center gap-3 rounded-[10px] border-2 p-4 cursor-pointer transition-all",
                  timing === "now"
                    ? "border-brand-ink bg-brand-mist"
                    : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 hover:border-gray-300 dark:hover:border-gray-500",
                ].join(" ")}
              >
                <input
                  type="radio"
                  name="timing"
                  value="now"
                  checked={timing === "now"}
                  onChange={() => setTiming("now")}
                  className="sr-only"
                />
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-brand-ink text-white shrink-0">
                  <Clock size={20} aria-hidden="true" />
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">Sofort</span>
                  <p className="text-xs text-gray-500">Wechsel ab nächstem Zyklus</p>
                </div>
              </label>

              <label
                className={[
                  "flex items-center gap-3 rounded-[10px] border-2 p-4 cursor-pointer transition-all",
                  timing === "date"
                    ? "border-brand-ink bg-brand-mist"
                    : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 hover:border-gray-300 dark:hover:border-gray-500",
                ].join(" ")}
              >
                <input
                  type="radio"
                  name="timing"
                  value="date"
                  checked={timing === "date"}
                  onChange={() => setTiming("date")}
                  className="sr-only"
                />
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-brand-ink text-white shrink-0">
                  <Calendar size={20} aria-hidden="true" />
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">Datum</span>
                  <p className="text-xs text-gray-500">Bestimmten Tag wählen</p>
                </div>
              </label>
            </div>

            {timing === "date" && (
              <div className="mt-4">
                <OraiDatePicker
                  value={switchDate}
                  onChange={(date) => setSwitchDate(date ?? null)}
                  label="Wechseldatum"
                  placeholder="TT.MM.JJJJ"
                />
              </div>
            )}
          </fieldset>

          {/* 24-Month Commitment Gate */}
          <div className="pt-2">
            <Checkbox
              id="commit-24m"
              checked={commit24Months}
              onCheckedChange={(checked) => setCommit24Months(checked === true)}
              label="Ich stimme der 24-monatigen Vertragsbindung zu"
            />
            <p className="mt-1 ml-[52px] text-xs text-gray-400">
              Bei vorzeitiger Kündigung berechnen wir eine Gebühr.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-gray-200 dark:border-gray-700 px-6 py-4">
          <p className="text-xs text-gray-400">Alle Preise zzgl. MwSt.</p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit || !commit24Months}
              className="px-5 py-2 text-sm font-medium text-white bg-brand-ink rounded-lg hover:bg-brand-slate transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Tarif wechseln
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

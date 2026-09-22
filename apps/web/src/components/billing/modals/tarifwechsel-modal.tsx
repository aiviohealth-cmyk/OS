"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { Checkbox } from "@/components/ui/Checkbox";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { useToast } from "@/components/ui/Toaster";
import { X, Clock, Calendar, Info, Check } from "lucide-react";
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
  const toast = useToast();

  if (!open) return null;

  const canSubmit = timing === "now" || (timing === "date" && switchDate);

  const tariffName = TARIFFS.find((t) => t.id === selectedTariff)?.name ?? "";

  const handleSubmit = () => {
    if (!canSubmit || !commit24Months) return;
    toast.success(
      `Wechsel zu ${tariffName} beauftragt. Ab sofort ${TARIFFS.find((t) => t.id === selectedTariff)?.priceLabel} Rabatt, Abrechnung zum 01. des Monats.`
    );
    onClose();
  };

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[rgba(10,10,15,.12)]";

  const selectedBorder = "border-brand-ink bg-brand-mist";
  const unselectedBorder = "border-gray-200 bg-white hover:border-gray-300";

  const closeButton = `w-[36px] h-[36px] max-md:w-[44px] max-md:h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-[6px] hover:bg-[#F5F7FA] transition-colors ${focusRing}`;

  const desktopContent = (
    <>
      <fieldset>
        <legend className="text-[13px] font-semibold text-brand-ink mb-3">Neuer Tarif</legend>
        <div className="grid grid-cols-3 gap-3">
          {TARIFFS.map((tariff) => {
            const isSelected = selectedTariff === tariff.id;
            return (
              <label
                key={tariff.id}
                className={`relative flex flex-col items-center gap-1 rounded-[10px] border-2 p-4 cursor-pointer transition-all ${focusRing} ${isSelected ? selectedBorder : unselectedBorder}`}
              >
                <input
                  type="radio"
                  name="tariff"
                  value={tariff.id}
                  checked={isSelected}
                  onChange={() => setSelectedTariff(tariff.id)}
                  className="sr-only"
                />
                <span className="text-[13px] font-semibold text-brand-ink">{tariff.name}</span>
                <span className="text-xl font-bold text-brand-ink">{tariff.priceLabel}</span>
                <span className="text-[12px] text-gray-500">{tariff.priceSuffix}</span>
                <span className="text-[11px] text-gray-500 text-center leading-tight mt-1">
                  {tariff.description}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-[13px] font-semibold text-brand-ink mb-3">Wechselzeitpunkt</legend>
        <div className="grid grid-cols-2 gap-3">
          <label
            className={`flex items-center gap-3 rounded-[10px] border-2 p-4 cursor-pointer transition-all ${focusRing} ${timing === "now" ? selectedBorder : unselectedBorder}`}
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
              <span className="text-[13px] font-medium text-brand-ink">Sofort</span>
              <p className="text-[12px] text-gray-500">Wechsel ab nächstem Zyklus</p>
            </div>
          </label>

          <label
            className={`flex items-center gap-3 rounded-[10px] border-2 p-4 cursor-pointer transition-all ${focusRing} ${timing === "date" ? selectedBorder : unselectedBorder}`}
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
              <span className="text-[13px] font-medium text-brand-ink">Datum</span>
              <p className="text-[12px] text-gray-500">Bestimmten Tag wählen</p>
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
    </>
  );

  const mobileContent = (
    <div className="space-y-5">
      <fieldset>
        <legend className="text-[13px] font-semibold text-brand-ink mb-3">Neuer Tarif</legend>
        <div className="flex flex-col gap-2.5">
          {TARIFFS.map((tariff) => {
            const isSelected = selectedTariff === tariff.id;
            return (
              <label
                key={tariff.id}
                className={`flex items-center gap-3 rounded-[10px] border-2 p-4 cursor-pointer transition-all ${focusRing} ${isSelected ? selectedBorder : unselectedBorder}`}
              >
                <input
                  type="radio"
                  name="tariff-mobile"
                  value={tariff.id}
                  checked={isSelected}
                  onChange={() => setSelectedTariff(tariff.id)}
                  className="sr-only"
                />
                <div className="flex-1">
                  <span className="text-[13px] font-semibold text-brand-ink">{tariff.name}</span>
                  <span className="text-[12px] text-gray-500 ml-2">
                    {tariff.priceLabel} · {tariff.priceSuffix}
                  </span>
                </div>
                <span className="text-[11px] text-gray-500 text-right">{tariff.description}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-[13px] font-semibold text-brand-ink mb-3">Wechselzeitpunkt</legend>
        <div className="flex flex-col gap-2.5">
          <label
            className={`flex items-center gap-3 rounded-[10px] border-2 p-4 cursor-pointer transition-all ${focusRing} ${timing === "now" ? selectedBorder : unselectedBorder}`}
          >
            <input
              type="radio"
              name="timing-mobile"
              value="now"
              checked={timing === "now"}
              onChange={() => setTiming("now")}
              className="sr-only"
            />
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-brand-ink text-white shrink-0">
              <Clock size={20} aria-hidden="true" />
            </div>
            <div>
              <span className="text-[13px] font-medium text-brand-ink">Sofort</span>
              <p className="text-[12px] text-gray-500">Wechsel ab nächstem Zyklus</p>
            </div>
          </label>

          <label
            className={`flex items-center gap-3 rounded-[10px] border-2 p-4 cursor-pointer transition-all ${focusRing} ${timing === "date" ? selectedBorder : unselectedBorder}`}
          >
            <input
              type="radio"
              name="timing-mobile"
              value="date"
              checked={timing === "date"}
              onChange={() => setTiming("date")}
              className="sr-only"
            />
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-brand-ink text-white shrink-0">
              <Calendar size={20} aria-hidden="true" />
            </div>
            <div>
              <span className="text-[13px] font-medium text-brand-ink">Datum</span>
              <p className="text-[12px] text-gray-500">Bestimmten Tag wählen</p>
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
    </div>
  );

  const infobox = (
    <div className="flex items-start gap-2.5 bg-gray-50 border border-gray-200 rounded-[10px] p-3">
      <Info className="w-4 h-4 text-gray-500 mt-0.5 shrink-0" aria-hidden="true" />
      <p className="text-[12px] text-gray-500 leading-[1.45]">
        Der Rabatt gilt ab Start, der erste Monat wird anteilig berechnet. Abgerechnet wird immer
        zum 01. des Monats: Grundgebühr und Guthaben werden gemäß Tarif gutgeschrieben bzw.
        abgebucht. Basis endet automatisch.
      </p>
    </div>
  );

  const commitSection = (
    <div>
      <Checkbox
        id="commit-24m"
        checked={commit24Months}
        onCheckedChange={(checked) => setCommit24Months(checked === true)}
        label="Ich bestätige die Laufzeit von 24 Monaten (bis 30. Sept. 2028). Die Grundgebühr wird monatlich vom Guthaben abgebucht; ein Wechsel zu Pro ist jederzeit möglich, zurück zu Basis erst nach Laufzeitende."
      />
    </div>
  );

  const desktopFooter = (
    <div className="flex items-center justify-between gap-3 border-t border-gray-200 px-6 py-4">
      <p className="text-[12px] text-gray-500">Alle Preise zzgl. MwSt.</p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onClose}
          className={`h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-gray-700 bg-white border border-gray-300 rounded-[6px] hover:bg-[#F5F7FA] transition-colors ${focusRing}`}
        >
          Abbrechen
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!canSubmit || !commit24Months}
          className={`h-[36px] max-md:h-[44px] px-4 text-[13px] font-medium text-white bg-brand-ink rounded-[6px] hover:bg-brand-slate transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 ${focusRing}`}
        >
          <Check size={16} />
          Wechsel beauftragen
        </button>
      </div>
    </div>
  );

  const mobileFooter = (
    <div className="px-5 py-4 border-t border-gray-200 grid grid-cols-2 gap-2">
      <button
        type="button"
        onClick={onClose}
        className={`h-[44px] text-[14px] font-medium bg-white border border-gray-300 text-gray-700 rounded-[6px] ${focusRing}`}
      >
        Abbrechen
      </button>
      <button
        type="button"
        onClick={handleSubmit}
        disabled={!canSubmit || !commit24Months}
        className={`h-[48px] text-[14px] font-medium bg-brand-ink text-white rounded-[6px] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 ${focusRing}`}
      >
        <Check size={16} />
        Wechsel beauftragen
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <div className="fixed inset-0 z-[60] items-center justify-center p-4 max-md:hidden flex">
        <BackdropOverlay onClick={onClose} className="bg-[rgba(10,10,15,.4)]" />
        <div
          className="relative z-10 w-full max-w-[560px] max-h-[90vh] rounded-[16px] bg-white shadow-[0_12px_32px_rgba(10,10,15,.16)] flex flex-col"
          // biome-ignore lint/a11y/useSemanticElements: div with role=dialog needed for flex layout
          role="dialog"
          aria-modal="true"
          aria-label="Tarifwechsel"
        >
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 shrink-0">
            <h2 className="text-[18px] font-semibold leading-[1.3] text-brand-ink">Tarifwechsel</h2>
            <button type="button" onClick={onClose} className={closeButton} aria-label="Schließen">
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="px-6 py-5 space-y-6 overflow-y-auto">
            {desktopContent}
            {infobox}
            {commitSection}
          </div>

          {desktopFooter}
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <div className="fixed inset-0 z-[60] max-md:flex md:hidden flex-col justify-end">
        <div
          className="fixed inset-0 bg-[rgba(10,10,15,.4)]"
          onClick={onClose}
          onKeyDown={(e) => {
            if (e.key === "Escape") onClose();
          }}
          aria-hidden="true"
        />
        <div
          className="relative bg-white rounded-t-[20px] shadow-[0_-8px_32px_rgba(10,10,15,.16)] flex flex-col max-h-[85vh]"
          // biome-ignore lint/a11y/useSemanticElements: div with role=dialog needed for flex layout
          role="dialog"
          aria-modal="true"
          aria-label="Tarifwechsel"
        >
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-9 h-1 rounded-full bg-[#D1D5DB]" />
          </div>

          <div className="px-5 pb-3 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <h2 className="text-[18px] font-semibold text-brand-ink">Tarifwechsel</h2>
              <button
                type="button"
                onClick={onClose}
                className={`w-[44px] h-[44px] flex items-center justify-center text-gray-400 hover:text-gray-600 rounded-[6px] hover:bg-[#F5F7FA] transition-colors ${focusRing}`}
                aria-label="Schließen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {mobileContent}
            {infobox}
            {commitSection}
          </div>

          {mobileFooter}
        </div>
      </div>
    </>
  );
}

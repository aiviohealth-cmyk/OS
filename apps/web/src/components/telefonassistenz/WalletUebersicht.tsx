"use client";

import { useState } from "react";
import { History, FileText, Copy, Share2, Wallet } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";
import { resolveRoleShortcode } from "@/components/ui/RechteprofilBadge";
import { StatusPill } from "@/components/ui/StatusPill";
import { Dialog } from "@/components/ui/Dialog";

const GUTHABEN = 1248.5;
const AUTO_AUF_DATUM = "15.09.2026";
const AUTO_AUF_BETRAG = 200;

const TARIFE = [
  { name: "Basis", rabatt: "0 %", preis: "0 €/Mt", cta: "Aktuell", current: true },
  { name: "Smart", rabatt: "30 %", preis: "200 €/Mt", cta: "Tarif wechseln", current: false },
  { name: "Pro", rabatt: "60 %", preis: "400 €/Mt", cta: "Tarif wechseln", current: false },
];

interface WalletUebersichtProps {
  onAufladenOpen: () => void;
  onZahlungsmethodeOpen: () => void;
  onVerlaufOpen: () => void;
  onRechnungenOpen: () => void;
  onTarifwechselOpen: () => void;
  onEmpfehlungTeilenOpen: () => void;
}

export function WalletUebersicht({
  onAufladenOpen,
  onZahlungsmethodeOpen,
  onVerlaufOpen,
  onRechnungenOpen,
  onTarifwechselOpen,
  onEmpfehlungTeilenOpen,
}: WalletUebersichtProps) {
  const { user } = useAuth();
  const isGeschaeftsfuehrung = user?.role === ROLES.GF;

  if (!isGeschaeftsfuehrung) {
    return null;
  }

  return (
    <div className="flex flex-col gap-[16px]">
      {/* Guthaben Header */}
      <div className="bg-white border border-[#E5E7EB] rounded-[10px] p-[28px] mobile:p-[20px]">
        <div className="grid grid-cols-[1fr_1.45fr] mobile:grid-cols-1 gap-[16px]">
          {/* Guthaben Hero */}
          <div>
            <div className="flex items-center gap-[10px] flex-wrap">
              <span className="text-[56px] tablet:text-[48px] mobile:text-[44px] font-[700] tracking-[-.03em] tabular-nums text-[#0A0A0F] leading-none">
                {GUTHABEN.toLocaleString("de-DE", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
                <span className="text-[20px] font-[500] text-[#6B7280] ml-[4px]">€</span>
              </span>
              <StatusPill status="active" className="!bg-[#D1FAE5] !text-[#065F46] pr-3">
                Auto-Aufladung aktiv
              </StatusPill>
            </div>
            <p className="text-[14px] text-[#6B7280] mt-[8px]">
              Auto-Aufladung ab 100 € · Nächste: {AUTO_AUF_BETRAG} € am {AUTO_AUF_DATUM}
            </p>
            <div className="flex gap-[8px] mt-[16px] flex-wrap">
              <button
                type="button"
                onClick={onAufladenOpen}
                className="inline-flex items-center h-[36px] px-[16px] rounded-[8px] bg-[#0A0A0F] text-white text-[13px] font-[600] hover:bg-[#1A1A2E] transition-colors focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
              >
                <Wallet className="w-[16px] h-[16px] mr-[8px]" aria-hidden="true" />
                Jetzt aufladen
              </button>
              <button
                type="button"
                onClick={onZahlungsmethodeOpen}
                className="inline-flex items-center h-[36px] px-[16px] rounded-[8px] border border-[#D1D5DB] bg-white text-[#0A0A0F] text-[13px] font-[600] hover:bg-[#F5F7FA] transition-colors focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
              >
                Zahlungsmethode
              </button>
            </div>
          </div>

          {/* Action Icons */}
          <div className="flex items-start justify-end gap-[8px] mobile:justify-start">
            <IconButton icon={History} label="Verlauf" onClick={onVerlaufOpen} />
            <IconButton icon={FileText} label="Rechnungen" onClick={onRechnungenOpen} />
          </div>
        </div>
      </div>

      {/* Tarif-Karte */}
      <div className="bg-white border border-[#E5E7EB] rounded-[10px] p-[28px] mobile:p-[20px]">
        <h3 className="text-[14px] font-[600] text-[#0A0A0F] mb-[16px]">Dein Tarif</h3>
        <div className="grid grid-cols-[minmax(0,1.1fr)_repeat(3,minmax(0,1fr))] mobile:grid-cols-1 gap-[12px]">
          <div /> {/* Spacer for label column */}
          {TARIFE.map((tarif) => (
            <div
              key={tarif.name}
              className={`rounded-[10px] p-[16px] border ${
                tarif.current ? "border-[#0A0A0F] bg-[#F9FAFB]" : "border-[#E5E7EB]"
              }`}
            >
              <div className="text-[15px] font-[600] text-[#0A0A0F]">{tarif.name}</div>
              <div className="text-[11px] font-[600] tracking-[.08em] uppercase text-[#6B7280] mt-[4px]">
                Rabatt {tarif.rabatt}
              </div>
              <div className="text-[13px] text-[#374151] mt-[2px]">{tarif.preis}</div>
              <button
                type="button"
                onClick={tarif.current ? undefined : onTarifwechselOpen}
                disabled={tarif.current}
                className={`mt-[12px] w-full h-[32px] rounded-[6px] text-[13px] font-[600] transition-colors focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
                  tarif.current
                    ? "bg-[#F3F4F6] text-[#9CA3AF] cursor-default"
                    : "bg-[#0A0A0F] text-white hover:bg-[#1A1A2E]"
                }`}
              >
                {tarif.cta}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Empfehlungskarte */}
      <div className="bg-[#0A0A0F] rounded-[10px] p-[24px] mobile:p-[20px] text-white">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-[16px] font-[600]">Empfehlen & Guthaben sichern</h3>
            <p className="text-[13px] text-[#9CA3AF] mt-[4px]">
              Empfiehl Orai care und erhalte 50 € Guthaben pro Empfehlung.
            </p>
          </div>
          <button
            type="button"
            onClick={onEmpfehlungTeilenOpen}
            className="inline-flex items-center h-[36px] px-[16px] rounded-[8px] bg-white text-[#0A0A0F] text-[13px] font-[600] hover:bg-[#F5F7FA] transition-colors focus-visible:shadow-[0_0_0_3px_rgba(255,255,255,.3)] focus-visible:outline-none"
          >
            <Share2 className="w-[14px] h-[14px] mr-[6px]" aria-hidden="true" />
            Teilen
          </button>
        </div>
        <div className="mt-[16px] flex items-center gap-[8px] bg-[#1A1A2E] rounded-[8px] p-[12px]">
          <code className="flex-1 text-[13px] text-[#D1D5DB] select-all font-mono">
            orai.care/empfehlen/abc123
          </code>
          <button
            type="button"
            aria-label="Link kopieren"
            className="flex items-center justify-center w-[32px] h-[32px] rounded-[6px] text-[#9CA3AF] hover:text-white hover:bg-[#2A2A3E] transition-colors"
          >
            <Copy className="w-[14px] h-[14px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

function IconButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="flex items-center gap-[6px] h-[36px] px-[12px] rounded-[8px] border border-[#E5E7EB] bg-white text-[#0A0A0F] text-[13px] font-[500] hover:bg-[#F5F7FA] transition-colors focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
    >
      <Icon className="w-[16px] h-[16px]" aria-hidden="true" />
      {label}
    </button>
  );
}

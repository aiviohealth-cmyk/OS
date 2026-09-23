"use client";

import {
  History,
  FileText,
  Copy,
  Share2,
  Wallet,
  Check,
  MessageCircle,
  Mail,
  QrCode,
  Instagram,
  Facebook,
  Linkedin,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";

const GUTHABEN = 1248.5;
const AUTO_AUF_DATUM = "15.09.2026";
const AUTO_AUF_BETRAG = 200;

const TARIFE = [
  { name: "Basis", rabatt: "0 %", preis: "0 €/Mt", cta: "Aktuell", current: true },
  { name: "Smart", rabatt: "30 %", preis: "200 €/Mt", cta: "Tarif wechseln", current: false },
  { name: "Pro", rabatt: "60 %", preis: "400 €/Mt", cta: "Tarif wechseln", current: false },
];

const TARIF_DETAILS = [
  { label: "Laufzeit", basis: "1 Monat", smart: "1 Monat", pro: "1 Monat" },
  { label: "Grundgebühr", basis: "0 €", smart: "200 €", pro: "400 €" },
  { label: "Guthaben inklusive", basis: "50 €", smart: "200 €", pro: "500 €" },
  { label: "Ersparnis pro Jahr", basis: "0 €", smart: "2.400 €", pro: "6.000 €" },
];

const IMPACT_CALLS = 2860;
const IMPACT_HOURS = 190;
const IMPACT_PERCENTAGE = 87;

const MILESTONES = [
  { calls: 100, reward: "10 €" },
  { calls: 500, reward: "50 €" },
  { calls: 1000, reward: "100 €" },
  { calls: 5000, reward: "500 €" },
];

const EMPFEHLUNGEN = [
  {
    name: "Pflegedienst Sonnenschein",
    status: "In Bearbeitung" as const,
    gutschrift: "50 €",
    monat: "—",
  },
  {
    name: "Pflegedienst Lindenring",
    status: "Onboarding abgeschlossen" as const,
    gutschrift: "50 €",
    monat: "3,50 €",
  },
  {
    name: "Pflegedienst Bergblick",
    status: "Aktiv" as const,
    gutschrift: "50 €",
    monat: "12,80 €",
  },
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
      {/* Wallet Layout: Guthaben links ~35%, Tarif rechts ~60% — nebeneinander */}
      <div className="grid grid-cols-1 md:grid-cols-[35fr_60fr] gap-[16px]">
        {/* Guthaben Karte */}
        <div className="bg-white border border-[#E5E7EB] rounded-[10px] p-[20px] md:p-[28px]">
          <div className="flex items-center gap-[10px] flex-wrap">
            <span className="text-[44px] md:text-[48px] lg:text-[56px] font-[700] tracking-[-.03em] tabular-nums text-[#16A34A] leading-none">
              {GUTHABEN.toLocaleString("de-DE", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
              <span className="text-[20px] font-[500] text-[#16A34A] ml-[4px]">€</span>
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-[4mm] font-semibold text-[8pt] bg-[#D1FAE5] text-[#065F46]">
              Auto-Aufladung aktiv
            </span>
          </div>
          <p className="text-[14px] text-[#6B7280] mt-[8px]">
            Auto-Aufladung ab 100 € · Nächste: {AUTO_AUF_BETRAG} € am {AUTO_AUF_DATUM}
          </p>
          <div className="flex gap-[8px] mt-[16px] flex-wrap">
            <button
              type="button"
              onClick={onAufladenOpen}
              className="inline-flex items-center h-[36px] min-h-[44px] px-[16px] rounded-[8px] bg-[#0A0A0F] text-white text-[13px] font-[600] hover:bg-[#1A1A2E] transition-colors focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
            >
              <Wallet className="w-[16px] h-[16px] mr-[8px]" aria-hidden="true" />
              Jetzt aufladen
            </button>
            <button
              type="button"
              onClick={onZahlungsmethodeOpen}
              className="inline-flex items-center h-[36px] min-h-[44px] px-[16px] rounded-[8px] border border-[#D1D5DB] bg-white text-[#0A0A0F] text-[13px] font-[600] hover:bg-[#F5F7FA] transition-colors focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
            >
              Zahlungsmethode
            </button>
          </div>
          <div className="flex items-start gap-[8px] mt-[16px]">
            <IconButton icon={History} label="Verlauf" onClick={onVerlaufOpen} />
            <IconButton icon={FileText} label="Rechnungen" onClick={onRechnungenOpen} />
          </div>
        </div>

        {/* Tarif-Karte */}
        <div className="bg-white border border-[#E5E7EB] rounded-[10px] p-[20px] md:p-[28px]">
          <h3 className="text-[14px] font-[600] text-[#0A0A0F] mb-[16px]">Dein Tarif</h3>
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.1fr)_repeat(3,minmax(0,1fr))] gap-[12px]">
            <div />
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

          {/* Tarif-Vergleichstabelle */}
          <div className="mt-[20px]">
            <h4 className="text-[13px] font-[600] text-[#6B7280] uppercase tracking-[.06em] mb-[8px]">
              Tarif-Vergleich
            </h4>
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-[#E5E7EB]">
                    <th className="text-left py-[8px] pr-[12px] text-[#6B7280] font-[500]" />
                    {TARIFE.map((t) => (
                      <th
                        key={t.name}
                        className={`text-left py-[8px] px-[8px] font-[600] ${t.current ? "text-[#0A0A0F]" : "text-[#6B7280]"}`}
                      >
                        {t.name}
                        {t.current && (
                          <span className="ml-[4px] text-[10px] text-[#16A34A] font-[600]">
                            (aktuell)
                          </span>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {TARIF_DETAILS.map((row) => (
                    <tr key={row.label} className="border-b border-[#F3F4F6]">
                      <td className="py-[8px] pr-[12px] text-[#374151]">{row.label}</td>
                      <td className="py-[8px] px-[8px] text-[#374151]">{row.basis}</td>
                      <td className="py-[8px] px-[8px] text-[#374151]">{row.smart}</td>
                      <td className="py-[8px] px-[8px] text-[#374151]">{row.pro}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Community-Sektion */}
      <div className="bg-white border border-[#E5E7EB] rounded-[10px] p-[20px] md:p-[28px]">
        <h3 className="text-[16px] font-[600] text-[#0A0A0F] mb-[16px]">Community</h3>

        {/* Einladungslink-Box */}
        <div className="flex items-center gap-[8px] bg-[#F9FAFB] rounded-[8px] p-[12px] mb-[16px]">
          <code className="flex-1 text-[13px] text-[#374151] select-all font-mono">
            orai.care/r/abc123
          </code>
          <button
            type="button"
            aria-label="Link kopieren"
            className="flex items-center justify-center w-[32px] h-[32px] rounded-[6px] text-[#6B7280] hover:text-[#0A0A0F] hover:bg-[#E5E7EB] transition-colors"
          >
            <Copy className="w-[14px] h-[14px]" aria-hidden="true" />
          </button>
        </div>

        {/* Social Sharing */}
        <div className="flex flex-wrap gap-[8px] mb-[20px]">
          <button
            type="button"
            aria-label="WhatsApp"
            className="flex items-center gap-[6px] h-[32px] min-h-[44px] px-[12px] rounded-[6px] border border-[#E5E7EB] bg-white text-[#0A0A0F] text-[12px] font-[500] hover:bg-[#F5F7FA] transition-colors"
          >
            <MessageCircle className="w-[14px] h-[14px]" aria-hidden="true" />
            WhatsApp
          </button>
          <button
            type="button"
            aria-label="E-Mail"
            className="flex items-center gap-[6px] h-[32px] min-h-[44px] px-[12px] rounded-[6px] border border-[#E5E7EB] bg-white text-[#0A0A0F] text-[12px] font-[500] hover:bg-[#F5F7FA] transition-colors"
          >
            <Mail className="w-[14px] h-[14px]" aria-hidden="true" />
            E-Mail
          </button>
          <button
            type="button"
            aria-label="QR-Code"
            className="flex items-center gap-[6px] h-[32px] min-h-[44px] px-[12px] rounded-[6px] border border-[#E5E7EB] bg-white text-[#0A0A0F] text-[12px] font-[500] hover:bg-[#F5F7FA] transition-colors"
          >
            <QrCode className="w-[14px] h-[14px]" aria-hidden="true" />
            QR-Code
          </button>
          <button
            type="button"
            aria-label="Instagram"
            className="flex items-center gap-[6px] h-[32px] min-h-[44px] px-[12px] rounded-[6px] border border-[#E5E7EB] bg-white text-[#0A0A0F] text-[12px] font-[500] hover:bg-[#F5F7FA] transition-colors"
          >
            <Instagram className="w-[14px] h-[14px]" aria-hidden="true" />
            Instagram
          </button>
          <button
            type="button"
            aria-label="Facebook"
            className="flex items-center gap-[6px] h-[32px] min-h-[44px] px-[12px] rounded-[6px] border border-[#E5E7EB] bg-white text-[#0A0A0F] text-[12px] font-[500] hover:bg-[#F5F7FA] transition-colors"
          >
            <Facebook className="w-[14px] h-[14px]" aria-hidden="true" />
            Facebook
          </button>
          <button
            type="button"
            aria-label="LinkedIn"
            className="flex items-center gap-[6px] h-[32px] min-h-[44px] px-[12px] rounded-[6px] border border-[#E5E7EB] bg-white text-[#0A0A0F] text-[12px] font-[500] hover:bg-[#F5F7FA] transition-colors"
          >
            <Linkedin className="w-[14px] h-[14px]" aria-hidden="true" />
            LinkedIn
          </button>
        </div>

        {/* Impact-Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-[12px] mb-[20px]">
          <div className="bg-[#F0FDF4] rounded-[8px] p-[12px] text-center">
            <div className="text-[24px] font-[700] text-[#16A34A]">
              {IMPACT_CALLS.toLocaleString("de-DE")}
            </div>
            <div className="text-[11px] text-[#6B7280] mt-[2px]">Anrufe</div>
          </div>
          <div className="bg-[#F0FDF4] rounded-[8px] p-[12px] text-center">
            <div className="text-[24px] font-[700] text-[#16A34A]">≈{IMPACT_HOURS}h</div>
            <div className="text-[11px] text-[#6B7280] mt-[2px]">Gesprächszeit</div>
          </div>
          <div className="bg-[#F0FDF4] rounded-[8px] p-[12px] text-center">
            <div className="text-[24px] font-[700] text-[#16A34A]">{IMPACT_PERCENTAGE}%</div>
            <div className="text-[11px] text-[#6B7280] mt-[2px]">Zufriedenheit</div>
          </div>
        </div>

        {/* Mitgliedschafts-Milestones */}
        <h4 className="text-[13px] font-[600] text-[#0A0A0F] mb-[8px]">Empfehlungs-Meilensteine</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-[8px] mb-[20px]">
          {MILESTONES.map((m) => (
            <div
              key={m.calls}
              className="border border-[#E5E7EB] rounded-[8px] p-[10px] text-center"
            >
              <div className="text-[14px] font-[600] text-[#0A0A0F]">{m.calls}</div>
              <div className="text-[10px] text-[#6B7280]">Anrufe</div>
              <div className="text-[12px] font-[600] text-[#16A34A] mt-[2px]">{m.reward}</div>
            </div>
          ))}
        </div>

        {/* Empfehlungs-Tabelle */}
        <h4 className="text-[13px] font-[600] text-[#0A0A0F] mb-[8px]">Empfehlungen</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#E5E7EB]">
                <th className="text-left py-[8px] pr-[12px] text-[#6B7280] font-[500]">
                  Pflegedienst
                </th>
                <th className="text-left py-[8px] px-[8px] text-[#6B7280] font-[500]">
                  Onboarding
                </th>
                <th className="text-left py-[8px] px-[8px] text-[#6B7280] font-[500]">
                  Gutschrift
                </th>
                <th className="text-left py-[8px] px-[8px] text-[#6B7280] font-[500]">€/Monat</th>
              </tr>
            </thead>
            <tbody>
              {EMPFEHLUNGEN.map((emp) => (
                <tr key={emp.name} className="border-b border-[#F3F4F6]">
                  <td className="py-[8px] pr-[12px] text-[#374151]">{emp.name}</td>
                  <td className="py-[8px] px-[8px]">
                    <span
                      className={`inline-flex items-center gap-[4px] text-[11px] font-[500] px-[6px] py-[2px] rounded-[4px] ${
                        emp.status === "Aktiv"
                          ? "bg-[#D1FAE5] text-[#065F46]"
                          : emp.status === "Onboarding abgeschlossen"
                            ? "bg-[#DBEAFE] text-[#1E40AF]"
                            : "bg-[#FEF3C7] text-[#92400E]"
                      }`}
                    >
                      {emp.status === "Aktiv" && <Check className="w-[10px] h-[10px]" />}
                      {emp.status}
                    </span>
                  </td>
                  <td className="py-[8px] px-[8px] text-[#374151]">{emp.gutschrift}</td>
                  <td className="py-[8px] px-[8px] text-[#374151]">{emp.monat}</td>
                </tr>
              ))}
            </tbody>
          </table>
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

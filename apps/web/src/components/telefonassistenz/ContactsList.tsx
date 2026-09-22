"use client";

import { useState } from "react";
import {
  Filter,
  Upload,
  Plus,
  ChevronRight,
  Search,
  X,
  FileText,
  LinkIcon,
  ClipboardPaste,
  Users,
} from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { TelephoneEmptyState } from "./TelephoneEmptyState";
import { showTelephoneToast } from "./TelephoneToast";
import { AiStrip } from "./AiStrip";
import type { Contact } from "./contacts-types";
import { getContactTypeLabel } from "./contacts-types";

interface ContactsListProps {
  contacts: Contact[];
  totalCount: number;
  hasMore: boolean;
  filterLabel?: string;
  onFilterClick?: () => void;
  onSearch?: (query: string) => void;
  onImportCsv?: () => void;
  onCreateContact?: () => void;
  onOpenContact?: (contact: Contact) => void;
  onLoadMore?: () => void;
  searchQuery?: string;
}

function StatusPillContact({
  tone,
  label,
}: {
  tone: string;
  label: string;
}) {
  const colorMap: Record<string, string> = {
    info: "bg-[#DBEAFE] text-[#1E40AF]",
    success: "bg-[#D1FAE5] text-[#047857]",
    danger: "bg-[#FEE2E2] text-[#B91C1C]",
    neutral: "bg-[#F3F4F6] text-[#374151]",
    sage: "bg-[#D1FAE5] text-[#065F46]",
    sand: "bg-[#FEF3C7] text-[#92400E]",
    slate: "bg-[#DBEAFE] text-[#1E40AF]",
    plum: "bg-[#EDE9FE] text-[#5B21B6]",
  };

  return (
    <span
      className={`inline-flex items-center h-[20px] px-[6px] rounded-[999px] text-[11px] font-semibold ${
        colorMap[tone] || colorMap.info
      }`}
    >
      {label}
    </span>
  );
}

function ContactAiHintCard({ onClose }: { onClose: () => void }) {
  return (
    <div className="hidden lg:block absolute right-6 bottom-[108px] w-[300px] bg-white border border-[#E5E7EB] rounded-[12px] shadow-[0_12px_32px_rgba(10,10,15,.16)] p-[16px_16px_12px] z-[2]">
      <div className="flex items-start gap-2">
        <div className="flex-1 text-[14px] text-[#0A0A0F] leading-[1.5]">
          Soll ich deine Kontakte einpflegen? Gib mir eine Quelle wie eine Datei, Webadresse oder
          einen Text und ich lege die Anrufer:innen mit Typ und Telefonnummer an.
        </div>
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 w-[28px] h-[28px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors"
          aria-label="Hinweis schließen"
        >
          <X className="w-4 h-4 text-[#6B7280]" />
        </button>
      </div>
      <div className="flex gap-[4px] flex-wrap mt-[10px]">
        <Button variant="secondary" size="sm" className="h-[28px] text-[13px] gap-1">
          <FileText className="w-3.5 h-3.5" />
          Datei
        </Button>
        <Button variant="secondary" size="sm" className="h-[28px] text-[13px] gap-1">
          <LinkIcon className="w-3.5 h-3.5" />
          Webadresse
        </Button>
        <Button variant="secondary" size="sm" className="h-[28px] text-[13px] gap-1">
          <ClipboardPaste className="w-3.5 h-3.5" />
          Text
        </Button>
      </div>
      <div className="text-[12px] text-[#6B7280] leading-[1.4] mt-[6px]">
        Die Quelle wird nur zum Einpflegen genutzt und nicht gespeichert.
      </div>
    </div>
  );
}

export function ContactsList({
  contacts,
  totalCount,
  hasMore,
  filterLabel = "Alle Kontakte",
  onFilterClick,
  onSearch,
  onImportCsv,
  onCreateContact,
  onOpenContact,
  onLoadMore,
  searchQuery = "",
}: ContactsListProps) {
  const [searchValue, setSearchValue] = useState(searchQuery);
  const [showAiHint, setShowAiHint] = useState(true);

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    onSearch?.(value);
  };

  if (contacts.length === 0) {
    return (
      <div className="mt-4">
        <TelephoneEmptyState
          icon={Users}
          title="Noch niemand angerufen"
          description="Deine Kontakte erscheinen hier automatisch, sobald Mira den ersten Anruf annimmt."
          primaryAction={{
            label: "CSV importieren",
            onClick: () => onImportCsv?.(),
            variant: "secondary",
          }}
          secondaryAction={{
            label: "Mira einpflegen lassen",
            onClick: () =>
              showTelephoneToast({
                message:
                  "Mira pflegt die Kontakte ein. Du bekommst eine Benachrichtigung, sobald sie fertig ist.",
                type: "folgeschritt",
              }),
            variant: "primary",
          }}
        />
      </div>
    );
  }

  return (
    <div className="mt-4 relative">
      {/* Filter & Action Bar */}
      <div className="flex items-center justify-between gap-4 mb-4">
        <div className="flex gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="h-[28px] text-[13px] gap-1.5"
            onClick={onFilterClick}
          >
            <Filter className="w-3.5 h-3.5" />
            {filterLabel}
          </Button>
        </div>
        <div className="flex gap-2 items-center">
          {/* Desktop search */}
          <div className="hidden md:flex relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
            <input
              type="text"
              placeholder="Name oder Nummer"
              value={searchValue}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-[240px] lg:w-[240px] md:w-[220px] h-[36px] pl-[34px] pr-[10px] rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-1 focus:ring-[#0A0A0F]"
            />
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="h-[28px] text-[13px] gap-1.5"
            onClick={onImportCsv}
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CSV importieren</span>
            <span className="sm:hidden">CSV</span>
          </Button>
          <Button size="sm" className="h-[28px] text-[13px] gap-1.5" onClick={onCreateContact}>
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Kontakt anlegen</span>
            <span className="sm:hidden">Kontakt</span>
          </Button>
        </div>
      </div>

      {/* Mobile search */}
      <div className="md:hidden mb-3 relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
        <input
          type="text"
          placeholder="Name oder Nummer"
          value={searchValue}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="w-full h-[44px] pl-[34px] pr-[10px] rounded-[6px] border border-[#D1D5DB] bg-white text-[15px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-1 focus:ring-[#0A0A0F]"
        />
      </div>

      {/* Mobile filter + create row */}
      <div className="md:hidden flex items-center justify-between gap-2 mb-3">
        <Button
          variant="secondary"
          size="sm"
          className="h-[36px] text-[13px] gap-1.5"
          onClick={onFilterClick}
        >
          <Filter className="w-3.5 h-3.5" />
          {filterLabel} · {totalCount}
        </Button>
        <Button size="sm" className="h-[36px] text-[13px] gap-1.5" onClick={onCreateContact}>
          <Plus className="w-3.5 h-3.5" />
          Kontakt
        </Button>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-[10px] overflow-hidden relative">
        {showAiHint && <ContactAiHintCard onClose={() => setShowAiHint(false)} />}

        {/* Desktop & Tablet: Table Header */}
        <div className="hidden md:grid grid-cols-[1.6fr_140px_1fr_160px_64px_36px] gap-4 px-[20px] py-[10px_8px] text-[11px] font-semibold tracking-[.06em] uppercase text-[#9CA3AF]">
          <span>Kontakt</span>
          <span>Typ</span>
          <span>Telefon</span>
          <span>Letzter Anruf</span>
          <span className="text-right">Anrufe</span>
          <span />
        </div>

        {/* Tablet variant header */}
        <div className="hidden lg:hidden md:grid grid-cols-[1.6fr_120px_1fr_64px_36px] gap-4 px-[20px] py-[10px_8px] text-[11px] font-semibold tracking-[.06em] uppercase text-[#9CA3AF]">
          <span>Kontakt</span>
          <span>Typ</span>
          <span>Telefon · letzter Anruf</span>
          <span className="text-right">Anrufe</span>
          <span />
        </div>

        {/* Desktop rows */}
        {contacts.map((contact) => (
          <div key={contact.id}>
            {/* Desktop row */}
            <div
              role="button"
              tabIndex={0}
              className="hidden lg:grid grid-cols-[1.6fr_140px_1fr_160px_64px_36px] gap-4 items-center h-[60px] px-[20px] border-t border-[#F3F4F6] text-[13px] text-[#374151] cursor-pointer hover:bg-[#F9FAFB] transition-colors"
              onClick={() => onOpenContact?.(contact)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenContact?.(contact);
                }
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-[32px] h-[32px] rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[12px] font-semibold shrink-0">
                  {contact.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[#0A0A0F] truncate">
                    {contact.name}
                  </div>
                  <div className="flex items-center gap-1.5 text-[12px] text-[#6B7280] mt-[2px] truncate">
                    {contact.byAi && <AiStrip />}
                    <span className="truncate">{contact.sub}</span>
                  </div>
                </div>
              </div>
              <StatusPillContact tone={contact.tone} label={getContactTypeLabel(contact.type)} />
              <span className="tabular-nums whitespace-nowrap">{contact.phone}</span>
              <span className="whitespace-nowrap">{contact.lastCall}</span>
              <span className="text-right font-medium text-[#0A0A0F] tabular-nums">
                {contact.calls}
              </span>
              <button
                type="button"
                className="w-[36px] h-[36px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors"
                aria-label="Kontakt öffnen"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenContact?.(contact);
                }}
              >
                <ChevronRight className="w-4 h-4 text-[#6B7280]" />
              </button>
            </div>

            {/* Tablet row */}
            <div
              role="button"
              tabIndex={0}
              className="hidden md:grid lg:hidden grid-cols-[1.6fr_120px_1fr_64px_36px] gap-4 items-center h-[60px] px-[20px] border-t border-[#F3F4F6] text-[13px] text-[#374151] cursor-pointer hover:bg-[#F9FAFB] transition-colors"
              onClick={() => onOpenContact?.(contact)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenContact?.(contact);
                }
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-[32px] h-[32px] rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[12px] font-semibold shrink-0">
                  {contact.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[#0A0A0F] truncate">
                    {contact.name}
                  </div>
                  <div className="text-[12px] text-[#6B7280] mt-[2px] truncate">{contact.sub}</div>
                </div>
              </div>
              <StatusPillContact tone={contact.tone} label={getContactTypeLabel(contact.type)} />
              <div className="min-w-0">
                <div className="tabular-nums truncate">{contact.phone}</div>
                <div className="text-[12px] text-[#6B7280] mt-[2px] truncate">
                  {contact.lastCall}
                </div>
              </div>
              <span className="text-right font-medium text-[#0A0A0F] tabular-nums">
                {contact.calls}
              </span>
              <button
                type="button"
                className="w-[36px] h-[36px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors"
                aria-label="Kontakt öffnen"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenContact?.(contact);
                }}
              >
                <ChevronRight className="w-4 h-4 text-[#6B7280]" />
              </button>
            </div>

            {/* Mobile row */}
            <div
              role="button"
              tabIndex={0}
              className="md:hidden flex items-center gap-3 min-h-[68px] px-[16px_8px_10px_16px] border-t border-[#F3F4F6] cursor-pointer hover:bg-[#F9FAFB] transition-colors"
              onClick={() => onOpenContact?.(contact)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenContact?.(contact);
                }
              }}
            >
              <div className="w-[36px] h-[36px] rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[13px] font-semibold shrink-0">
                {contact.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[15px] font-semibold text-[#0A0A0F] truncate">
                    {contact.name}
                  </span>
                  <StatusPillContact
                    tone={contact.tone}
                    label={getContactTypeLabel(contact.type)}
                  />
                </div>
                <div className="text-[13px] text-[#6B7280] mt-[2px] truncate">
                  {contact.phone} · {contact.lastCall} · {contact.calls} Anrufe
                </div>
              </div>
              <button
                type="button"
                className="w-[44px] h-[44px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors shrink-0"
                aria-label="Öffnen"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenContact?.(contact);
                }}
              >
                <ChevronRight className="w-5 h-5 text-[#6B7280]" />
              </button>
            </div>
          </div>
        ))}

        {/* Footer */}
        <div className="flex items-center justify-between px-[20px] py-[12px] border-t border-[#F3F4F6] text-[13px] text-[#6B7280]">
          <span>
            {contacts.length} von {totalCount} Kontakten
          </span>
          {hasMore && (
            <Button variant="ghost" size="sm" className="h-[28px] text-[13px]" onClick={onLoadMore}>
              Mehr laden
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

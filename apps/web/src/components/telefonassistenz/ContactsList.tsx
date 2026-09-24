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
import { getContactTypeLabel, statusPillColor, getContactInitials } from "./contacts-types";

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

function StatusPillContact({ tone, label }: { tone: string; label: string }) {
  return (
    <span
      className={`inline-flex items-center h-[20px] px-[6px] rounded-[9999px] text-[11px] font-semibold w-fit whitespace-nowrap ${statusPillColor(tone)}`}
    >
      {label}
    </span>
  );
}

function ContactAiHintCard({ onClose }: { onClose: () => void }) {
  return (
    <div className="hidden lg:block w-[300px] bg-white border border-[#E5E7EB] rounded-[10px] shadow-[0_12px_32px_rgba(10,10,15,.16)] p-[16px_16px_12px] self-start shrink-0">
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
    <div className="mt-4">
      {/* Filter & Action Bar — single variant */}
      <div className="hidden md:flex items-center justify-between gap-4 mb-4">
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
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
            <input
              type="text"
              placeholder="Name oder Nummer"
              value={searchValue}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-[240px] h-[36px] pl-[34px] pr-[10px] rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
            />
          </div>
          <Button
            size="sm"
            className="h-[28px] min-h-[44px] text-[13px] gap-1.5"
            onClick={onCreateContact}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Kontakt anlegen</span>
          </Button>
        </div>
      </div>

      {/* Mobile toolbar: search + filter row */}
      <div className="md:hidden flex flex-col gap-2 mb-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF] pointer-events-none" />
          <input
            type="text"
            placeholder="Name oder Nummer"
            value={searchValue}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full h-[44px] pl-[34px] pr-[10px] rounded-[6px] border border-[#D1D5DB] bg-white text-[15px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
          />
        </div>
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="h-[36px] text-[13px] gap-1.5"
            onClick={onFilterClick}
          >
            <Filter className="w-3.5 h-3.5" />
            Alle Kontakte · {totalCount}
          </Button>
          <Button
            size="sm"
            className="h-[36px] min-h-[44px] text-[13px] gap-1.5"
            onClick={onCreateContact}
          >
            <Plus className="w-3.5 h-3.5" />
            Kontakt
          </Button>
        </div>
      </div>

      <div className="lg:flex lg:gap-[16px] items-start">
        <div className="bg-white border border-[#E5E7EB] rounded-[10px] flex-1 min-w-0">
          {/* Desktop header (xl+) */}
          <div className="hidden xl:grid grid-cols-[1.6fr_140px_1fr_160px_64px_36px] gap-4 px-[20px] pt-[10px] pb-[8px] text-[11px] font-semibold tracking-[.06em] uppercase text-[#9CA3AF] border-b border-[#F3F4F6]">
            <span>Kontakt</span>
            <span>Typ</span>
            <span>Telefon</span>
            <span>Letzter Anruf</span>
            <span className="text-right">Anrufe</span>
            <span />
          </div>

          {/* Tablet header (md–xl) */}
          <div className="hidden md:grid xl:hidden grid-cols-[1.8fr_140px_1.2fr_70px_36px] gap-4 px-[20px] pt-[10px] pb-[8px] text-[11px] font-semibold tracking-[.06em] uppercase text-[#9CA3AF] border-b border-[#F3F4F6]">
            <span>Kontakt</span>
            <span>Typ</span>
            <span>Telefon · letzter Anruf</span>
            <span className="text-right">Anrufe</span>
            <span />
          </div>

          {/* Desktop rows */}
          {/* biome-ignore lint/a11y/useSemanticElements: custom list widget */}
          {/* biome-ignore lint/a11y/useFocusableInteractive: focusable via child options */}
          <div role="listbox" aria-label="Kontaktliste">
            {contacts.map((contact) => (
              // biome-ignore lint/a11y/useSemanticElements: custom list widget, <option> not suitable
              <div key={contact.id} role="option" aria-selected={false} tabIndex={0}>
                {/* Desktop row (xl+) */}
                <div
                  className="hidden xl:grid grid-cols-[1.6fr_140px_1fr_160px_64px_36px] gap-4 items-center h-[60px] px-[20px] border-t border-[#F3F4F6] text-[13px] text-[#374151] cursor-pointer hover:bg-[#F9FAFB] transition-colors"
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
                      {getContactInitials(contact.name)}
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
                  <StatusPillContact
                    tone={contact.tone}
                    label={getContactTypeLabel(contact.type)}
                  />
                  <span className="tabular-nums whitespace-nowrap">{contact.phone}</span>
                  <span className="whitespace-nowrap">{contact.lastCall}</span>
                  <span className="text-right font-medium text-[#0A0A0F] tabular-nums">
                    {contact.calls}
                  </span>
                  <button
                    type="button"
                    className="min-w-[44px] min-h-[44px] w-[36px] h-[36px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors"
                    aria-label="Kontakt öffnen"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenContact?.(contact);
                    }}
                  >
                    <ChevronRight className="w-4 h-4 text-[#6B7280]" />
                  </button>
                </div>

                {/* Tablet row (md–xl) */}
                <div
                  className="hidden md:grid xl:hidden grid-cols-[1.8fr_140px_1.2fr_70px_36px] gap-4 items-center h-[60px] px-[20px] border-t border-[#F3F4F6] text-[13px] text-[#374151] cursor-pointer hover:bg-[#F9FAFB] transition-colors"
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
                      {getContactInitials(contact.name)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-[#0A0A0F] truncate">
                        {contact.name}
                      </div>
                      <div className="text-[12px] text-[#6B7280] mt-[2px] truncate">
                        {contact.sub}
                      </div>
                    </div>
                  </div>
                  <StatusPillContact
                    tone={contact.tone}
                    label={getContactTypeLabel(contact.type)}
                  />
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
                    className="min-w-[44px] min-h-[44px] w-[36px] h-[36px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors"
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
                  className="md:hidden flex items-center gap-3 min-h-[68px] px-[16px] py-[10px_8px] border-t border-[#F3F4F6] cursor-pointer hover:bg-[#F9FAFB] transition-colors"
                  onClick={() => onOpenContact?.(contact)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onOpenContact?.(contact);
                    }
                  }}
                >
                  <div className="w-[36px] h-[36px] rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[13px] font-semibold shrink-0">
                    {getContactInitials(contact.name)}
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
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between px-[20px] py-[12px] border-t border-[#F3F4F6] text-[13px] text-[#6B7280]">
            <span>
              {contacts.length} von {totalCount} Kontakten
            </span>
            {hasMore && (
              <Button
                variant="ghost"
                size="sm"
                className="h-[28px] min-h-[44px] text-[13px]"
                onClick={onLoadMore}
              >
                Mehr laden
              </Button>
            )}
          </div>
        </div>

        {showAiHint && <ContactAiHintCard onClose={() => setShowAiHint(false)} />}
      </div>
    </div>
  );
}

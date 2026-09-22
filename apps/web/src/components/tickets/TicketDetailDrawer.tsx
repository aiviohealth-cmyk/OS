"use client";

import type { Ticket, TicketHistoryEntry } from "@/lib/types/tickets";
import {
  X,
  Layers,
  EyeOff,
  Play,
  FileText,
  Paperclip,
  ChevronRight,
  MessageCircle,
} from "lucide-react";
import { useState } from "react";
import { CategoryDot } from "./CategoryDot";

interface TicketDetailDrawerProps {
  open: boolean;
  ticket: Ticket;
  history: TicketHistoryEntry[];
  onClose: () => void;
  onAssign: () => void;
  onCloseTicket: () => void;
}

export function TicketDetailDrawer({
  open,
  ticket,
  history,
  onClose,
  onAssign,
  onCloseTicket,
}: TicketDetailDrawerProps) {
  const [resourcesVisible, setResourcesVisible] = useState(false);

  const assigneeName =
    ticket.assignee.type === "ki_mira"
      ? "KI Mira"
      : (ticket.assignee.shortName ?? ticket.assignee.name);

  return (
    <>
      {/* Scrim */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-[rgba(10,10,15,.4)]"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Drawer */}
      <div
        className={`fixed top-[56px] right-0 bottom-0 w-[520px] max-md:w-full z-40 bg-white border-l border-[#E5E7EB] shadow-[-8px_0_24px_rgba(10,10,15,.06)] transition-transform duration-[240ms] ease-out flex flex-col ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={`Ticket ${ticket.number}`}
      >
        {/* Header */}
        <div className="pl-[20px] pr-[24px] py-5 border-b border-[#F3F4F6] flex items-start justify-between shrink-0">
          <div className="min-w-0 flex-1">
            <div className="text-[12px] text-[#6B7280] mb-0.5">{ticket.number}</div>
            <h2 className="text-[18px] font-semibold text-[#0A0A0F] leading-tight truncate">
              {ticket.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-[6px] text-[#6B7280] hover:bg-[#F5F7FA] transition-colors shrink-0 ml-4"
            aria-label="Schließen"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="pl-[20px] pr-[24px] py-6 space-y-6">
            {/* Meta Grid */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              <MetaItem label="Zuständig" value={assigneeName} />
              <MetaItem label="Nächster Schritt" value={ticket.nextStep ?? "–"} />
              <MetaItem label="Kategorie" value={categoryLabel(ticket.category)} />
              <MetaItem label="Eingegangen" value={formatDate(ticket.createdAt)} />
            </div>

            {/* KI Summary */}
            {ticket.summary && (
              <div>
                <div className="text-[11px] font-bold text-[#6B7280] uppercase tracking-[0.14em] mb-2">
                  KI-Zusammenfassung
                </div>
                <p className="text-[14px] text-[#374151] leading-[1.55]">{ticket.summary}</p>
              </div>
            )}

            {/* Verlauf */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="text-[11px] font-bold text-[#6B7280] uppercase tracking-[0.14em]">
                  Verlauf
                </div>
                <button
                  type="button"
                  onClick={() => setResourcesVisible(!resourcesVisible)}
                  className="h-7 px-2 text-[12px] font-medium text-[#374151] flex items-center gap-1.5 rounded-[6px] hover:bg-[#F5F7FA] transition-colors"
                >
                  {resourcesVisible ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Ressourcen ausblenden
                    </>
                  ) : (
                    <>
                      <Layers className="w-3.5 h-3.5" />{" "}
                      {history.reduce((sum, h) => sum + (h.resources?.length ?? 0), 0)} Ressourcen
                      anzeigen
                    </>
                  )}
                </button>
              </div>

              {/* Timeline */}
              <div className="space-y-0">
                {history.map((entry, idx) => (
                  <div key={entry.id} className="grid grid-cols-[96px_12px_1fr] gap-3">
                    {/* Time */}
                    <div className="text-[12px] text-[#6B7280] tabular-nums pt-0.5 text-right">
                      {formatTime(entry.timestamp)}
                    </div>

                    {/* Dot + Line */}
                    <div className="flex flex-col items-center">
                      <div className="w-2 h-2 rounded-full border border-[#D1D5DB] bg-white shrink-0" />
                      {idx < history.length - 1 && (
                        <div className="w-px flex-1 bg-[#E5E7EB] mt-0.5" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="pb-4">
                      <div className="text-[13px] font-medium text-[#0A0A0F]">{entry.label}</div>
                      {entry.sublabel && (
                        <div className="text-[12px] text-[#6B7280] mt-0.5">{entry.sublabel}</div>
                      )}

                      {/* Audio/Transcript Buttons */}
                      {entry.hasAudio && (
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            type="button"
                            className="h-7 px-2.5 text-[12px] font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-[6px] flex items-center gap-1.5 hover:bg-[#F5F7FA] transition-colors"
                          >
                            <Play className="w-3.5 h-3.5" />
                            Aufnahme abspielen
                          </button>
                          <button
                            type="button"
                            className="h-7 px-2.5 text-[12px] font-medium text-[#374151] bg-white border border-[#D1D5DB] rounded-[6px] flex items-center gap-1.5 hover:bg-[#F5F7FA] transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            Transkript öffnen
                          </button>
                        </div>
                      )}

                      {/* Resources */}
                      {resourcesVisible && entry.resources && entry.resources.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {entry.resources.map((r) => (
                            <div
                              key={r.id}
                              className="h-7 px-2.5 text-[12px] text-[#374151] bg-[#F9FAFB] border border-[#E5E7EB] rounded-[6px] flex items-center gap-1.5"
                            >
                              <FileText className="w-3 h-3 text-[#9CA3AF]" />
                              <span className="truncate max-w-[120px]">{r.label}</span>
                              <span className="text-[10px] text-[#9CA3AF]">· {r.kind}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* Internal Note at end */}
                <div className="grid grid-cols-[96px_12px_1fr] gap-3">
                  <div className="text-[12px] text-[#6B7280] tabular-nums pt-0.5 text-right">
                    jetzt
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="w-2 h-2 rounded-full border-2 border-[#D1D5DB] bg-white shrink-0" />
                  </div>
                  <div className="pb-4">
                    <div className="border border-[#D1D5DB] rounded-[6px] overflow-hidden">
                      <textarea
                        placeholder="Interne Notiz eingeben..."
                        className="w-full min-h-[72px] p-3 text-[13px] text-[#374151] placeholder:text-[#9CA3AF] resize-none border-0 focus:outline-none"
                        aria-label="Interne Notiz"
                      />
                      <div className="flex items-center justify-between px-3 py-2 bg-[#F9FAFB] border-t border-[#F3F4F6]">
                        <button
                          type="button"
                          className="w-7 h-7 flex items-center justify-center rounded text-[#9CA3AF] hover:bg-[#E5E7EB] transition-colors"
                          aria-label="Datei anhängen"
                        >
                          <Paperclip className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          className="h-7 px-2.5 text-[12px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px] hover:bg-[#F5F7FA] transition-colors"
                        >
                          Notiz speichern
                        </button>
                      </div>
                    </div>
                    <div className="text-[11px] text-[#9CA3AF] mt-1 flex items-center gap-1">
                      <MessageCircle className="w-3 h-3" />
                      Sichtbar für Mitarbeiter und KI
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Card */}
            {(ticket.contactName || ticket.caller) && (
              <div className="flex items-center justify-between p-2.5 bg-white border border-[#E5E7EB] rounded-[8px]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[14px] font-semibold shrink-0">
                    {(ticket.contactName ?? ticket.caller).charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-[#0A0A0F] truncate">
                      {ticket.contactName ?? ticket.caller}
                    </div>
                    {ticket.contactSubline && (
                      <div className="text-[12px] text-[#6B7280] truncate">
                        {ticket.contactSubline}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="w-9 h-9 flex items-center justify-center rounded text-[#9CA3AF] hover:bg-[#F5F7FA] transition-colors shrink-0"
                  aria-label="Kontakt öffnen"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="pl-[20px] pr-[24px] py-4 border-t border-[#E5E7EB] flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onAssign}
            className="flex-1 h-9 px-4 text-[13px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px] flex items-center justify-center gap-1.5 hover:bg-[#F5F7FA] transition-colors"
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
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
            Zuweisen
          </button>
          <button
            type="button"
            onClick={onCloseTicket}
            className="flex-1 h-9 px-4 text-[13px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center justify-center gap-1.5 hover:bg-[#1A1A2E] transition-colors"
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
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <path d="m9 11 3 3L22 4" />
            </svg>
            Abschließen
          </button>
        </div>
      </div>
    </>
  );
}

function MetaItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] font-bold text-[#9CA3AF] uppercase tracking-[0.14em] mb-0.5">
        {label}
      </div>
      <div className="text-[13px] text-[#374151]">{value}</div>
    </div>
  );
}

function categoryLabel(category: string): string {
  const labels: Record<string, string> = {
    rueckruf: "Rückruf",
    verordnung: "Verordnung",
    termin: "Termin",
    abrechnung: "Abrechnung",
    krankmeldung: "Krankmeldung",
    sonstiges: "Sonstiges",
    notfall: "Notfall",
  };
  return labels[category] ?? category;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("de-DE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatTime(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

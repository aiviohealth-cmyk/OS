"use client";

import type { Ticket, StaffMember } from "@/lib/types/tickets";
import { X, Paperclip, MessageCircle, Check, UserRoundPlus } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { AiStrip } from "@/components/telefonassistenz/AiStrip";

interface AssignTicketDialogProps {
  open: boolean;
  ticket: Ticket;
  staff: StaffMember[];
  currentUser?: StaffMember;
  onClose: () => void;
  onAssign: (assigneeId: string, note?: string) => void;
}

export function AssignTicketDialog({
  open,
  ticket,
  staff,
  currentUser,
  onClose,
  onAssign,
}: AssignTicketDialogProps) {
  const [selectedId, setSelectedId] = useState<string | null>("mira");
  const [note, setNote] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);

  if (!open) return null;

  const mira = staff.find((s) => s.isMira);
  const team = staff.filter((s) => !s.isMira && !s.isCurrentUser);
  const selectedPerson = selectedId ? staff.find((s) => s.id === selectedId) : null;

  return createPortal(
    <>
      {/* Scrim */}
      <div
        className="fixed inset-0 z-50 bg-[rgba(10,10,15,.4)]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Desktop Dialog */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 max-md:hidden">
        <div
          className="w-[520px] bg-white rounded-[16px] shadow-[0_12px_32px_rgba(10,10,15,.16)] flex flex-col max-h-[90vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Ticket zuweisen"
        >
          {/* Header */}
          <div className="px-6 pt-6 pb-4 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[18px] font-semibold text-[#0A0A0F] leading-tight">
                  Ticket zuweisen
                </h2>
                <p className="text-[13px] text-[#6B7280] mt-1">
                  {ticket.number} · {ticket.title} · aktuell bei{" "}
                  {ticket.assignee.type === "ki_mira" ? "KI Mira" : ticket.assignee.shortName}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 flex items-center justify-center rounded text-[#6B7280] hover:bg-[#F5F7FA] transition-colors shrink-0"
                aria-label="Schließen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
            {/* Assign List */}
            <div>
              <div className="text-[13px] font-medium text-[#0A0A0F] mb-2">Zuweisen an</div>
              <div className="border border-[#E5E7EB] rounded-[8px] overflow-hidden">
                {/* KI Mira */}
                {mira && (
                  <AssigneeItem
                    name={mira.name}
                    sub={mira.role}
                    isMira
                    selected={selectedId === mira.id}
                    onSelect={() => setSelectedId(mira.id)}
                  />
                )}
                {/* Current User */}
                {currentUser && (
                  <AssigneeItem
                    name={currentUser.name}
                    sub={`${currentUser.role} · Ich`}
                    selected={selectedId === currentUser.id}
                    onSelect={() => setSelectedId(currentUser.id)}
                  />
                )}
                {/* Team */}
                {team.map((m) => (
                  <div key={m.id} className="border-t border-[#F3F4F6]">
                    <AssigneeItem
                      name={m.name}
                      sub={m.role}
                      selected={selectedId === m.id}
                      onSelect={() => setSelectedId(m.id)}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Note */}
            <div>
              <label className="text-[13px] font-medium text-[#0A0A0F] block mb-1.5">
                Notiz für {selectedPerson?.name?.split(" ")[0] ?? "Empfänger:in"}
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Notiz eingeben..."
                className="w-full px-3 py-2 text-[13px] text-[#374151] placeholder:text-[#9CA3AF] border border-[#D1D5DB] rounded-[6px] resize-none focus:outline-none focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)] focus:border-[#0A0A0F]"
                aria-label="Notiz"
              />
              <p className="text-[12px] text-[#6B7280] mt-1">
                Wird der Empfänger:in angezeigt und im Verlauf gespeichert.
              </p>
            </div>

            {/* Attachments */}
            <div>
              {attachments.length > 0 && (
                <div className="space-y-1.5 mb-2">
                  {attachments.map((name) => (
                    <div
                      key={name}
                      className="h-7 px-3 text-[12px] text-[#374151] bg-[#F9FAFB] border border-[#E5E7EB] rounded-[6px] flex items-center gap-2"
                    >
                      <FileTextIcon />
                      <span className="truncate flex-1">{name}</span>
                      <button
                        type="button"
                        onClick={() => setAttachments(attachments.filter((a) => a !== name))}
                        className="text-[#9CA3AF] hover:text-[#374151]"
                        aria-label={`${name} entfernen`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={() =>
                  setAttachments([...attachments, `Anlage_${attachments.length + 1}.pdf`])
                }
                className="h-7 px-2.5 text-[12px] font-medium text-[#374151] flex items-center gap-1.5 rounded hover:bg-[#F5F7FA] transition-colors"
              >
                <Paperclip className="w-3.5 h-3.5" />
                Datei anhängen
              </button>
            </div>

            {/* Hinweis */}
            <div className="flex items-start gap-2 text-[12px] text-[#6B7280]">
              <MessageCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <p>
                {selectedPerson?.name ?? "Die Person"} wird über ihren bevorzugten Kanal
                benachrichtigt (WhatsApp, aus der Registrierung) – Titel, Notiz und Link zum Ticket.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-[#E5E7EB] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 text-[13px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px] hover:bg-[#F5F7FA] transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={() => selectedId && onAssign(selectedId, note)}
              disabled={!selectedId}
              className="h-9 px-4 text-[13px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center gap-1.5 hover:bg-[#1A1A2E] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <UserRoundPlus className="w-4 h-4" />
              Zuweisen
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <div className="fixed inset-0 z-50 max-md:flex md:hidden flex-col justify-end">
        <div
          className="fixed inset-0 bg-[rgba(10,10,15,.4)]"
          onClick={onClose}
          aria-hidden="true"
        />
        <div
          className="relative bg-white rounded-t-[20px] shadow-[0_-8px_32px_rgba(10,10,15,.16)] flex flex-col max-h-[85vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Ticket zuweisen"
        >
          {/* Handle */}
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-9 h-1 rounded-full bg-[#D1D5DB]" />
          </div>

          {/* Header */}
          <div className="px-5 pb-3 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[18px] font-semibold text-[#0A0A0F]">Ticket zuweisen</h2>
                <p className="text-[13px] text-[#6B7280] mt-1">
                  {ticket.number} · {ticket.title}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 flex items-center justify-center rounded text-[#6B7280] hover:bg-[#F5F7FA] shrink-0"
                aria-label="Schließen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            {/* Assign List */}
            <div>
              <div className="text-[13px] font-medium text-[#0A0A0F] mb-2">Zuweisen an</div>
              <div className="border border-[#E5E7EB] rounded-[8px] overflow-hidden">
                {mira && (
                  <AssigneeItem
                    name={mira.name}
                    sub={mira.role}
                    isMira
                    selected={selectedId === mira.id}
                    onSelect={() => setSelectedId(mira.id)}
                    mobile
                  />
                )}
                {currentUser && (
                  <AssigneeItem
                    name={currentUser.name}
                    sub={`${currentUser.role} · Ich`}
                    selected={selectedId === currentUser.id}
                    onSelect={() => setSelectedId(currentUser.id)}
                    mobile
                  />
                )}
                {team.map((m) => (
                  <div key={m.id} className="border-t border-[#F3F4F6]">
                    <AssigneeItem
                      name={m.name}
                      sub={m.role}
                      selected={selectedId === m.id}
                      onSelect={() => setSelectedId(m.id)}
                      mobile
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Note */}
            <div>
              <label className="text-[13px] font-medium text-[#0A0A0F] block mb-1.5">
                Notiz für {selectedPerson?.name?.split(" ")[0] ?? "Empfänger:in"}
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="Notiz eingeben..."
                className="w-full px-3 py-2.5 text-[14px] text-[#374151] placeholder:text-[#9CA3AF] border border-[#D1D5DB] rounded-[6px] resize-none focus:outline-none"
                aria-label="Notiz"
              />
            </div>

            {/* Hinweis */}
            <div className="flex items-start gap-2 text-[12px] text-[#6B7280]">
              <MessageCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <p>
                {selectedPerson?.name ?? "Die Person"} wird über ihren bevorzugten Kanal
                benachrichtigt (WhatsApp, aus der Registrierung) – Titel, Notiz und Link zum Ticket.
              </p>
            </div>
          </div>

          {/* Footer */}
          <div className="px-5 py-4 border-t border-[#E5E7EB] grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 text-[14px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px] hover:bg-[#F5F7FA]"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={() => selectedId && onAssign(selectedId, note)}
              disabled={!selectedId}
              className="h-11 text-[14px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center justify-center gap-1.5 hover:bg-[#1A1A2E] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <UserRoundPlus className="w-4 h-4" />
              Zuweisen
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}

interface AssigneeItemProps {
  name: string;
  sub: string;
  selected?: boolean;
  isMira?: boolean;
  onSelect: () => void;
  mobile?: boolean;
}

function AssigneeItem({ name, sub, selected, isMira, onSelect, mobile }: AssigneeItemProps) {
  const height = mobile ? "h-[52px]" : "h-11";

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full flex items-center gap-3 px-3 transition-colors ${height} ${
        selected ? "bg-[#F5F7FA]" : "hover:bg-[#F9FAFB]"
      }`}
    >
      {isMira ? (
        <div className="flex items-center h-[18px] shrink-0">
          <AiStrip />
        </div>
      ) : (
        <div className="w-6 h-6 rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[10px] font-medium shrink-0">
          {name.charAt(0)}
        </div>
      )}
      <div className="flex-1 text-left min-w-0">
        <div className="text-[13px] font-medium text-[#0A0A0F]">{name}</div>
        <div className="text-[11px] text-[#6B7280]">{sub}</div>
      </div>
      {selected && <Check className="w-4 h-4 text-[#0A0A0F] shrink-0" />}
    </button>
  );
}

function FileTextIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

"use client";

import type { StaffMember } from "@/lib/types/tickets";
import { X, Paperclip, TicketIcon, ChevronDown } from "lucide-react";
import { useState } from "react";
import { createPortal } from "react-dom";
import { AiStrip } from "@/components/telefonassistenz/AiStrip";
import { PersonRolePicker } from "./PersonRolePicker";

interface CreateTicketDialogProps {
  open: boolean;
  staff: StaffMember[];
  onClose: () => void;
  onCreate: (data: { title: string; task: string }) => void;
}

const MOCK_CONTACTS = [
  { id: "c1", name: "Praxis Dr. Weber" },
  { id: "c2", name: "Margarete Meier" },
  { id: "c3", name: "Heinz Schneider" },
  { id: "c4", name: "Apotheke am Ring" },
];

export function CreateTicketDialog({ open, staff, onClose, onCreate }: CreateTicketDialogProps) {
  const [title, setTitle] = useState("");
  const [task, setTask] = useState("");
  const [selectedContacts, setSelectedContacts] = useState<string[]>([]);
  const [contactSearch, setContactSearch] = useState("");
  const [attachments, setAttachments] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ title?: string; task?: string }>({});
  const [shake, setShake] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string | null>(
    staff.find((s) => s.isMira)?.id ?? null
  );

  if (!open) return null;

  const handleSubmit = () => {
    const newErrors: { title?: string; task?: string } = {};
    if (!title.trim()) newErrors.title = "Bitte gib einen Titel für das Ticket ein.";
    if (!task.trim()) newErrors.task = "Bitte beschreibe die Aufgabe für Mira.";
    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      setShake(true);
      setTimeout(() => setShake(false), 320);
      return;
    }

    onCreate({ title: title.trim(), task: task.trim() });
    setTitle("");
    setTask("");
    setSelectedContacts([]);
    setContactSearch("");
    setAttachments([]);
    setErrors({});
  };

  const handleCancel = () => {
    setTitle("");
    setTask("");
    setSelectedContacts([]);
    setContactSearch("");
    setAttachments([]);
    setErrors({});
    setSelectedAssigneeId(staff.find((s) => s.isMira)?.id ?? null);
    setPickerOpen(false);
    onClose();
  };

  const handlePersonSelect = (personId: string) => {
    setSelectedAssigneeId(personId);
    setPickerOpen(false);
  };

  const selectedAssigneeName = selectedAssigneeId
    ? (staff.find((s) => s.id === selectedAssigneeId)?.name ?? "KI Mira")
    : "KI Mira";

  const filteredContacts = MOCK_CONTACTS.filter(
    (c) =>
      c.name.toLowerCase().includes(contactSearch.toLowerCase()) && !selectedContacts.includes(c.id)
  );

  const mira = staff.find((s) => s.isMira);

  return createPortal(
    <>
      {/* Scrim */}
      <div
        className="fixed inset-0 z-50 bg-[rgba(10,10,15,.4)]"
        onClick={handleCancel}
        aria-hidden="true"
      />

      {/* Desktop Dialog */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 max-md:hidden">
        <div
          className="w-[560px] bg-white rounded-[16px] shadow-[0_12px_32px_rgba(10,10,15,.16)] flex flex-col max-h-[90vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Ticket anlegen"
        >
          {/* Header */}
          <div className="px-6 pt-6 pb-4 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[18px] font-semibold text-[#0A0A0F] leading-tight">
                  Ticket anlegen
                </h2>
                <p className="text-[13px] text-[#6B7280] mt-1">
                  Mira übernimmt die Aufgabe und dokumentiert alles im Verlauf.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancel}
                className="w-9 h-9 flex items-center justify-center rounded text-[#6B7280] hover:bg-[#F5F7FA] transition-colors shrink-0"
                aria-label="Schließen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {/* Title */}
            <div>
              <label className="text-[13px] font-medium text-[#0A0A0F] block mb-1.5">Titel *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setErrors((prev) => ({ ...prev, title: undefined }));
                }}
                placeholder="Titel des Tickets"
                className={`w-full h-9 px-3 text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] rounded-[6px] border focus:outline-none focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)] ${
                  errors.title
                    ? "border-2 border-[#DC2626]"
                    : "border border-[#D1D5DB] focus:border-[#0A0A0F]"
                } ${shake && errors.title ? "animate-[shake_320ms_ease-in-out]" : ""}`}
                aria-label="Titel"
                aria-invalid={!!errors.title}
              />
              {errors.title && (
                <p className="text-[12px] font-medium text-[#DC2626] mt-1">{errors.title}</p>
              )}
            </div>

            {/* Task */}
            <div>
              <label className="text-[13px] font-medium text-[#0A0A0F] block mb-1.5">
                Aufgabe für Mira *
              </label>
              <textarea
                value={task}
                onChange={(e) => {
                  setTask(e.target.value);
                  setErrors((prev) => ({ ...prev, task: undefined }));
                }}
                rows={3}
                placeholder="Was soll Mira tun?"
                className={`w-full px-3 py-2 text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] rounded-[6px] resize-none focus:outline-none focus:ring-[3px] focus:ring-[rgba(10,10,15,.12)] ${
                  errors.task
                    ? "border-2 border-[#DC2626]"
                    : "border border-[#D1D5DB] focus:border-[#0A0A0F]"
                } ${shake && errors.task ? "animate-[shake_320ms_ease-in-out]" : ""}`}
                aria-label="Aufgabe für Mira"
                aria-invalid={!!errors.task}
              />
              {errors.task && (
                <p className="text-[12px] font-medium text-[#DC2626] mt-1">{errors.task}</p>
              )}
            </div>

            {/* Contacts Chip Field */}
            <div>
              <label className="text-[13px] font-medium text-[#0A0A0F] block mb-1.5">
                Kontakte
              </label>
              <div className="min-h-[40px] p-[5px_8px] border border-[#D1D5DB] rounded-[6px] flex flex-wrap items-center gap-1.5 focus-within:ring-[3px] focus-within:ring-[rgba(10,10,15,.12)] focus-within:border-[#0A0A0F]">
                {selectedContacts.map((id) => {
                  const contact = MOCK_CONTACTS.find((c) => c.id === id);
                  return contact ? (
                    <span
                      key={id}
                      className="h-7 rounded-full bg-[#F5F7FA] border border-[#E5E7EB] flex items-center gap-1 pl-[3px] pr-[6px]"
                    >
                      <span className="w-5 h-5 rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[9px] font-medium">
                        {contact.name.charAt(0)}
                      </span>
                      <span className="text-[12px] text-[#374151]">{contact.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedContacts(selectedContacts.filter((c) => c !== id))
                        }
                        className="text-[#9CA3AF] hover:text-[#374151]"
                        aria-label={`${contact.name} entfernen`}
                      >
                        <X className="w-[13px] h-[13px]" />
                      </button>
                    </span>
                  ) : null;
                })}
                <input
                  type="text"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder="Kontakt suchen …"
                  className="flex-1 min-w-[100px] h-7 text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] bg-transparent border-0 focus:outline-none"
                />
              </div>
              {contactSearch && filteredContacts.length > 0 && (
                <div className="mt-1 bg-white border border-[#E5E7EB] rounded-[6px] shadow-lg">
                  {filteredContacts.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedContacts([...selectedContacts, c.id]);
                        setContactSearch("");
                      }}
                      className="w-full text-left px-3 py-2 text-[13px] text-[#374151] hover:bg-[#F5F7FA]"
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              )}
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

            {/* Zuständig */}
            <div>
              <label className="text-[13px] font-medium text-[#0A0A0F] block mb-1.5">
                Zuständig
              </label>
              <div
                className="flex items-center gap-2 h-9 px-3 border border-[#D1D5DB] rounded-[6px] bg-white cursor-pointer hover:bg-[#F9FAFB]"
                onClick={() => setPickerOpen(true)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") setPickerOpen(true);
                }}
              >
                {selectedAssigneeId === staff.find((s) => s.isMira)?.id ? (
                  <div className="flex items-center h-[18px]">
                    <AiStrip />
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[10px] font-medium shrink-0">
                    {selectedAssigneeName.charAt(0)}
                  </div>
                )}
                <span className="text-[13px] text-[#0A0A0F] flex-1">{selectedAssigneeName}</span>
                <ChevronDown className="w-4 h-4 text-[#9CA3AF]" />
              </div>
            </div>

            <PersonRolePicker
              open={pickerOpen}
              staff={staff}
              onSelect={handlePersonSelect}
              onClose={() => setPickerOpen(false)}
            />

            {/* KI Hint Card */}
            <div className="p-3 bg-[#F5F7FA] border border-[#E5E7EB] rounded-[8px]">
              <div className="flex gap-3">
                <div className="flex items-center h-[18px] shrink-0 mt-0.5">
                  <AiStrip />
                </div>
                <div>
                  <div className="text-[14px] font-semibold text-[#0A0A0F]">So gehe ich vor</div>
                  <p className="text-[13px] text-[#374151] leading-[1.45] mt-1">
                    Ich rufe die Apotheke am Ring (+49 221 445 566) heute zwischen 09:00 und 17:00
                    Uhr an, bis zu 3 Versuche. Ergebnis kommt als Statusmeldung an Sabine Hoffmann
                    per WhatsApp, das Ticket schließe ich nur nach deiner Freigabe.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-[#E5E7EB] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="h-9 px-4 text-[13px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px] hover:bg-[#F5F7FA] transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="h-9 px-4 text-[13px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center gap-1.5 hover:bg-[#1A1A2E] transition-colors"
            >
              <TicketIcon className="w-4 h-4" />
              Ticket anlegen
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Bottom Sheet */}
      <div className="fixed inset-0 z-50 max-md:flex md:hidden flex-col justify-end">
        <div
          className="fixed inset-0 bg-[rgba(10,10,15,.4)]"
          onClick={handleCancel}
          aria-hidden="true"
        />
        <div
          className="relative bg-white rounded-t-[20px] shadow-[0_-8px_32px_rgba(10,10,15,.16)] flex flex-col max-h-[85vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Ticket anlegen"
        >
          {/* Handle */}
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-9 h-1 rounded-full bg-[#D1D5DB]" />
          </div>

          {/* Header */}
          <div className="px-5 pb-3 border-b border-[#F3F4F6]">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-[18px] font-semibold text-[#0A0A0F]">Ticket anlegen</h2>
                <p className="text-[13px] text-[#6B7280] mt-1">Mira übernimmt die Aufgabe.</p>
              </div>
              <button
                type="button"
                onClick={handleCancel}
                className="w-9 h-9 flex items-center justify-center rounded text-[#6B7280]"
                aria-label="Schließen"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
            <div>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Titel"
                className={`w-full h-11 px-3 text-[14px] text-[#0A0A0F] placeholder:text-[#9CA3AF] rounded-[6px] border ${
                  errors.title ? "border-2 border-[#DC2626]" : "border border-[#D1D5DB]"
                } focus:outline-none focus:border-[#0A0A0F]`}
                aria-label="Titel"
              />
            </div>
            <div>
              <textarea
                value={task}
                onChange={(e) => setTask(e.target.value)}
                rows={4}
                placeholder="Aufgabe für Mira"
                className={`w-full px-3 py-2.5 text-[14px] text-[#0A0A0F] placeholder:text-[#9CA3AF] rounded-[6px] resize-none border ${
                  errors.task ? "border-2 border-[#DC2626]" : "border border-[#D1D5DB]"
                } focus:outline-none focus:border-[#0A0A0F]`}
                aria-label="Aufgabe für Mira"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="px-5 py-4 border-t border-[#E5E7EB] grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCancel}
              className="h-11 text-[14px] font-medium bg-white border border-[#D1D5DB] text-[#374151] rounded-[6px]"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="h-11 text-[14px] font-medium bg-[#0A0A0F] text-white rounded-[6px] flex items-center justify-center gap-1.5"
            >
              <TicketIcon className="w-4 h-4" />
              Ticket anlegen
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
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

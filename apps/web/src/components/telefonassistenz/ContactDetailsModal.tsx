"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import {
  X,
  Ticket,
  Plus,
  Trash2,
  ChevronDown,
  Phone,
  PhoneIncoming,
  PhoneOutgoing,
  Play,
  FileText,
  Check,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/atoms/Button";
import { showTelephoneToast } from "./TelephoneToast";
import type { Contact, AuthLevel, TreatmentMode, PhoneNumber, ContactNote } from "./contacts-types";
import {
  CONTACT_TYPES,
  AUTH_OPTIONS,
  TREATMENT_OPTIONS,
  getContactTypeLabel,
  statusPillColor,
  getContactInitials,
} from "./contacts-types";

interface ContactDetailsModalProps {
  isOpen: boolean;
  contact: Contact | null;
  onClose: () => void;
  onSaved?: (updated: Contact) => void;
  onDeleted?: (id: string) => void;
}

export function ContactDetailsModal({
  isOpen,
  contact,
  onClose,
  onSaved,
  onDeleted,
}: ContactDetailsModalProps) {
  const [activeTab, setActiveTab] = useState<"calls" | "tickets">("calls");
  const [mobileTab, setMobileTab] = useState<"data" | "calls" | "tickets">("data");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [notes, setNotes] = useState<ContactNote[]>(contact?.notes ?? []);
  const [newNoteText, setNewNoteText] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState("");
  const [treatmentMode, setTreatmentMode] = useState<TreatmentMode>(
    contact?.treatmentMode ?? "standard"
  );
  const [phoneNumbers, setPhoneNumbers] = useState<PhoneNumber[]>(
    contact?.phoneNumbers ?? [{ id: crypto.randomUUID(), value: "" }]
  );

  const [type, setType] = useState<Contact["type"]>(contact?.type ?? "practice");
  const [name, setName] = useState(contact?.name ?? "");
  const [organization, setOrganization] = useState(contact?.organization ?? "");
  const [email, setEmail] = useState(contact?.email ?? "");
  const [address, setAddress] = useState(contact?.address ?? "");
  const [customerNumber, setCustomerNumber] = useState(
    contact?.knowledgeAttributes.customerNumber ?? ""
  );
  const [password, setPassword] = useState(contact?.knowledgeAttributes.password ?? "");
  const [birthDate, setBirthDate] = useState(contact?.knowledgeAttributes.birthDate ?? "");
  const [authLevel, setAuthLevel] = useState<AuthLevel>(
    contact?.knowledgeAttributes.authLevel ?? "none"
  );
  const [hintForMira, setHintForMira] = useState(contact?.note ?? "");

  const collectFormData = useCallback((): Contact => {
    if (!contact) return null as unknown as Contact;
    return {
      ...contact,
      type,
      name,
      organization,
      email,
      address,
      phoneNumbers,
      knowledgeAttributes: {
        ...contact.knowledgeAttributes,
        customerNumber,
        password,
        birthDate,
        authLevel,
      },
      note: hintForMira,
      treatmentMode,
      notes,
    };
  }, [
    contact,
    type,
    name,
    organization,
    email,
    address,
    phoneNumbers,
    customerNumber,
    password,
    birthDate,
    authLevel,
    hintForMira,
    treatmentMode,
    notes,
  ]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const mobileDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const isDesktop = window.matchMedia("(min-width: 768px)").matches;
    const dialog = isDesktop ? dialogRef.current : mobileDialogRef.current;
    if (!dialog) return;
    const focusable = dialog.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusable?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const focusableEls = [
        ...dialog.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        ),
      ];
      if (focusableEls.length === 0) return;
      const first = focusableEls[0]!;
      const last = focusableEls[focusableEls.length - 1]!;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trap);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", trap);
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  if (!isOpen || !contact) return null;

  const handleDelete = () => {
    onDeleted?.(contact.id);
    showTelephoneToast({
      message: `Kontakt „${contact.name}" gelöscht.`,
      type: "mechanical",
    });
    onClose();
  };

  const handleSave = () => {
    const updated = collectFormData();
    const savedName = updated.name;
    onSaved?.(updated);
    showTelephoneToast({
      message: `Kontakt „${savedName}" gespeichert.`,
      type: "mechanical",
      action: { label: "Öffnen", onClick: () => {} },
    });
    onClose();
  };

  const addNote = () => {
    if (!newNoteText.trim()) return;
    const note: ContactNote = {
      id: crypto.randomUUID(),
      text: newNoteText,
      author: "Du",
      timestamp: new Date().toLocaleDateString("de-DE", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
    };
    setNotes([...notes, note]);
    setNewNoteText("");
  };

  const startEditNote = (note: ContactNote) => {
    setEditingNoteId(note.id);
    setEditingNoteText(note.text);
  };

  const saveEditNote = () => {
    if (!editingNoteId) return;
    setNotes(notes.map((n) => (n.id === editingNoteId ? { ...n, text: editingNoteText } : n)));
    setEditingNoteId(null);
  };

  const deleteNote = (id: string) => {
    setNotes(notes.filter((n) => n.id !== id));
  };

  const addPhoneNumber = () => {
    setPhoneNumbers([...phoneNumbers, { id: crypto.randomUUID(), value: "" }]);
  };

  const removePhoneNumber = (id: string) => {
    if (phoneNumbers.length <= 1) return;
    setPhoneNumbers(phoneNumbers.filter((p) => p.id !== id));
  };

  const updatePhoneNumber = (id: string, value: string) => {
    setPhoneNumbers(phoneNumbers.map((p) => (p.id === id ? { ...p, value } : p)));
  };

  const statusPill = (tone: string, label: string, customClass?: string) => (
    <span
      className={`inline-flex items-center h-[20px] px-[6px] rounded-[9999px] text-[11px] font-semibold ${statusPillColor(tone)} ${customClass ?? ""}`}
    >
      {label}
    </span>
  );

  const renderTreatmentCards = (mobile: boolean) => (
    <div className="flex flex-col gap-[6px]">
      {TREATMENT_OPTIONS.map((opt) => {
        const selected = treatmentMode === opt.value;
        return (
          <div
            key={opt.value}
            onClick={() => setTreatmentMode(opt.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setTreatmentMode(opt.value);
              }
            }}
            className={`flex items-start gap-[10px] p-[10px_12px] rounded-[8px] border cursor-pointer transition-colors ${
              selected
                ? "border-[#0A0A0F] bg-[#F5F7FA]"
                : "border-[#E5E7EB] bg-white hover:border-[#D1D5DB]"
            }`}
          >
            <div
              className={`w-[16px] h-[16px] rounded-full border-2 shrink-0 mt-[2px] flex items-center justify-center ${
                selected ? "border-[#0A0A0F]" : "border-[#D1D5DB]"
              }`}
            >
              {selected && <div className="w-[8px] h-[8px] rounded-full bg-[#0A0A0F]" />}
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[14px] font-medium text-[#0A0A0F]">{opt.label}</span>
              <div className="text-[12px] text-[#6B7280] mt-[2px] leading-[1.4]">{opt.sub}</div>
              {selected && opt.value === "direct" && (
                <div className="mt-[8px] flex items-center gap-[8px] p-[8px_10px] bg-white rounded-[6px] border border-[#E5E7EB]">
                  <div className="w-[22px] h-[22px] rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[10px] font-semibold shrink-0">
                    A
                  </div>
                  <span className="text-[13px] text-[#0A0A0F] flex-1">Anna Schmidt · PDL</span>
                  <ChevronDown className="w-4 h-4 text-[#6B7280]" />
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderLeftColumn = (mobile: boolean) => (
    <div className={`${mobile ? "flex flex-col gap-[16px]" : "flex flex-col gap-[16px]"} min-w-0`}>
      {/* Typ */}
      <div className="flex flex-col gap-[6px]">
        <label htmlFor="cdm-type" className="text-[13px] font-medium text-[#374151]">
          Typ
        </label>
        <select
          id="cdm-type"
          value={type}
          onChange={(e) => setType(e.target.value as Contact["type"])}
          className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
            mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
          }`}
        >
          {CONTACT_TYPES.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Name */}
      <div className="flex flex-col gap-[6px]">
        <label htmlFor="cdm-name" className="text-[13px] font-medium text-[#374151]">
          Name <span className="text-[#B91C1C]">*</span>
        </label>
        <input
          id="cdm-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          type="text"
          className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
            mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
          }`}
        />
      </div>

      {/* Organisation */}
      <div className="flex flex-col gap-[6px]">
        <label htmlFor="cdm-org" className="text-[13px] font-medium text-[#374151]">
          Organisation
        </label>
        <input
          id="cdm-org"
          value={organization}
          onChange={(e) => setOrganization(e.target.value)}
          type="text"
          className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
            mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
          }`}
        />
      </div>

      {/* Telefonnummern */}
      <div className="flex flex-col gap-[8px]">
        <span className="text-[13px] font-medium text-[#374151]">
          Telefonnummern <span className="text-[#B91C1C]">*</span>
        </span>
        {phoneNumbers.map((phone, idx) => (
          <div key={phone.id} className="flex items-center gap-[8px]">
            <input
              type="tel"
              value={phone.value}
              onChange={(e) => updatePhoneNumber(phone.id, e.target.value)}
              className={`flex-1 rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
                mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
              }`}
            />
            <button
              type="button"
              onClick={() => removePhoneNumber(phone.id)}
              className={`flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors text-[#6B7280] ${
                mobile ? "w-[44px] h-[44px]" : "w-[32px] h-[32px]"
              }`}
              aria-label="Nummer entfernen"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
        <div className="flex">
          <Button
            variant="ghost"
            size="sm"
            className="h-[28px] text-[13px] gap-1"
            onClick={addPhoneNumber}
          >
            <Plus className="w-3.5 h-3.5" />
            Nummer hinzufügen
          </Button>
        </div>
      </div>

      {/* E-Mail & Adresse */}
      <div className="flex flex-col gap-[6px]">
        <label htmlFor="cdm-email" className="text-[13px] font-medium text-[#374151]">
          E-Mail
        </label>
        <input
          id="cdm-email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
            mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
          }`}
        />
      </div>
      <div className="flex flex-col gap-[6px]">
        <label htmlFor="cdm-address" className="text-[13px] font-medium text-[#374151]">
          Adresse
        </label>
        <input
          id="cdm-address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          type="text"
          className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
            mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
          }`}
        />
      </div>

      {/* Wissensmerkmale */}
      <div className="flex flex-col gap-[8px]">
        <div className="flex items-center justify-between gap-[8px]">
          <span className="text-[13px] font-medium text-[#374151]">
            Wissensmerkmale zur Identitätsprüfung
          </span>
          {contact.isVerified && statusPill("success", "Verifiziert")}
        </div>
        <div
          className={mobile ? "flex flex-col gap-[12px]" : "grid grid-cols-[1fr_1fr] gap-[12px]"}
        >
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="cdm-customer" className="text-[13px] font-medium text-[#374151]">
              Kundennummer
            </label>
            <input
              id="cdm-customer"
              value={customerNumber}
              onChange={(e) => setCustomerNumber(e.target.value)}
              type="text"
              className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
                mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
              }`}
            />
          </div>
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="cdm-pw" className="text-[13px] font-medium text-[#374151]">
              Individuelles Kennwort
            </label>
            <input
              id="cdm-pw"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="text"
              className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
                mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
              }`}
            />
          </div>
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="cdm-birth" className="text-[13px] font-medium text-[#374151]">
              Geburtsdatum der Klient:in
            </label>
            <input
              id="cdm-birth"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              type="text"
              placeholder="TT.MM.JJJJ"
              className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
                mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
              }`}
            />
          </div>
          <div className="flex flex-col gap-[6px]">
            <label htmlFor="cdm-auth" className="text-[13px] font-medium text-[#374151]">
              Berechtigung
            </label>
            <select
              id="cdm-auth"
              value={authLevel}
              onChange={(e) => setAuthLevel(e.target.value as AuthLevel)}
              className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none ${
                mobile ? "h-[44px] px-[10px]" : "h-[36px] px-[10px]"
              }`}
            >
              {AUTH_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="text-[12px] text-[#6B7280] leading-[1.4]">
          Mira fragt eines der Merkmale ab, bevor sie Auskunft zu Einsätzen oder Gesundheitsdaten
          gibt.
          {contact.verifiedBy && ` Verifiziert von ${contact.verifiedBy} am ${contact.verifiedAt}`}
        </div>
      </div>

      {/* Hinweis für Mira */}
      <div className="flex flex-col gap-[6px]">
        <label htmlFor="cdm-hint" className="text-[13px] font-medium text-[#374151]">
          Hinweis für Mira
        </label>
        <textarea
          id="cdm-hint"
          value={hintForMira}
          onChange={(e) => setHintForMira(e.target.value)}
          rows={2}
          className={`w-full rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none resize-none p-[10px] ${
            mobile ? "min-h-[80px]" : "min-h-[60px]"
          }`}
        />
      </div>

      {/* Behandlung durch Mira */}
      <div className="flex flex-col gap-[8px]">
        <span className="text-[13px] font-medium text-[#374151]">Behandlung durch Mira</span>
        {renderTreatmentCards(mobile)}
      </div>
    </div>
  );

  const renderCallHistory = () => (
    <div className="flex flex-col">
      {contact.callHistory.map((call) => (
        <div
          key={call.id}
          className="grid grid-cols-[24px_1fr_auto] gap-[12px] items-start py-[12px] border-b border-[#F3F4F6]"
        >
          <span className="w-[24px] h-[24px] rounded-[6px] bg-[#F3F4F6] flex items-center justify-center shrink-0">
            {call.direction === "incoming" ? (
              <PhoneIncoming className="w-[13px] h-[13px] text-[#374151]" />
            ) : (
              <PhoneOutgoing className="w-[13px] h-[13px] text-[#374151]" />
            )}
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[#0A0A0F]">{call.title}</div>
            <div className="flex items-center gap-[8px] text-[12px] text-[#6B7280] mt-[2px] flex-wrap">
              <span>{call.timestamp}</span>
              <span>·</span>
              <span>{call.kind}</span>
              {call.ticketLink && (
                <>
                  <span>·</span>
                  <button
                    type="button"
                    className="inline-flex items-center gap-[3px] text-[#0A0A0F] font-medium text-[12px] hover:underline"
                  >
                    <Ticket className="w-[11px] h-[11px] text-[#6B7280]" />
                    {call.ticketLink}
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="flex gap-[2px] shrink-0">
            {call.hasRecording && (
              <button
                type="button"
                className="w-[32px] h-[32px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors text-[#6B7280]"
                aria-label="Aufnahme abspielen"
              >
                <Play className="w-4 h-4" />
              </button>
            )}
            {call.hasTranscript && (
              <button
                type="button"
                className="w-[32px] h-[32px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors text-[#6B7280]"
                aria-label="Transkript öffnen"
              >
                <FileText className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  const renderNotes = () => (
    <div className="flex flex-col">
      <div className="text-[11px] font-bold tracking-[.14em] uppercase text-[#6B7280] mb-[4px]">
        Notizen
      </div>
      {notes.map((note) => (
        <div
          key={note.id}
          className="flex items-start gap-[8px] py-[10px] border-b border-[#F3F4F6]"
        >
          <div className="flex-1 min-w-0">
            {editingNoteId === note.id ? (
              <div
                contentEditable
                suppressContentEditableWarning
                onInput={(e) => setEditingNoteText(e.currentTarget.textContent ?? "")}
                onBlur={saveEditNote}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    saveEditNote();
                  }
                  if (e.key === "Escape") {
                    setEditingNoteId(null);
                  }
                }}
                style={{ margin: "-6px -8px" }}
                className="text-[13px] text-[#374151] leading-[1.5] p-[6px_8px] rounded-[6px] outline-none border border-[#0A0A0F] bg-white"
              >
                {editingNoteText}
              </div>
            ) : (
              <div
                onClick={() => startEditNote(note)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    startEditNote(note);
                  }
                }}
                style={{ margin: "-6px -8px" }}
                className="text-[13px] text-[#374151] leading-[1.5] p-[6px_8px] rounded-[6px] border border-transparent hover:bg-[#F9FAFB] cursor-text"
              >
                {note.text}
              </div>
            )}
            <div className="text-[12px] text-[#6B7280] mt-[1px]">
              {note.author} · {note.timestamp}
            </div>
          </div>
          <button
            type="button"
            onClick={() => deleteNote(note.id)}
            className="w-[32px] h-[32px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors text-[#6B7280] shrink-0"
            aria-label="Notiz löschen"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}
      <div className="flex items-center gap-[8px] mt-[10px]">
        <input
          type="text"
          placeholder="Notiz hinzufügen … (Enter speichert)"
          value={newNoteText}
          onChange={(e) => setNewNoteText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addNote();
            }
          }}
          className="flex-1 h-[36px] rounded-[6px] border border-[#D1D5DB] bg-white text-[13px] text-[#0A0A0F] placeholder:text-[#9CA3AF] px-[10px] focus-visible:shadow-[0_0_0_3px_rgba(10,10,15,.12)] focus-visible:outline-none"
        />
      </div>
      <div className="text-[12px] text-[#9CA3AF] mt-[6px]">
        Notizen sind direkt im Text editierbar; Anrufe und Tickets nur lesend.
      </div>
    </div>
  );

  const renderRightColumn = () => (
    <div className="flex flex-col min-w-0">
      {/* Tabs */}
      <div className="px-[24px] pt-[16px]">
        <div className="inline-flex gap-[2px] p-[3px] bg-[#F3F4F6] rounded-[8px]">
          {[
            {
              id: "calls" as const,
              label: "Anrufe",
              icon: Phone,
              count: contact.callHistory.length,
            },
            {
              id: "tickets" as const,
              label: "Tickets",
              icon: Ticket,
              count: contact.tickets.length,
            },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-[8px] h-[34px] px-[14px] rounded-[6px] text-[13px] font-medium transition-all ${
                  isActive
                    ? "bg-white text-[#0A0A0F] shadow-[0_1px_2px_rgba(10,10,15,.08)] font-semibold"
                    : "text-[#6B7280] hover:text-[#0A0A0F]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-[5px] rounded-full bg-[#0A0A0F] text-white text-[11px] font-semibold tabular-nums">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      <div className="px-[24px] pt-[8px] flex-1 overflow-auto">
        {activeTab === "calls" && renderCallHistory()}
        {activeTab === "tickets" && (
          <div className="flex flex-col">
            {contact.tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="flex items-center justify-between py-[10px] border-b border-[#F3F4F6]"
              >
                <div className="flex items-center gap-[8px]">
                  <Ticket className="w-4 h-4 text-[#6B7280]" />
                  <div>
                    <div className="text-[13px] font-medium text-[#0A0A0F]">{ticket.subject}</div>
                    <div className="text-[12px] text-[#6B7280]">{ticket.number}</div>
                  </div>
                </div>
                <span className="inline-flex items-center h-[20px] px-[5px] rounded-[9999px] text-[10px] font-semibold bg-[#F3F4F6] text-[#374151]">
                  {ticket.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Notes below tabs */}
      <div className="px-[24px] pt-[16px] pb-[8px]">{renderNotes()}</div>
    </div>
  );

  const renderMobileContent = () => (
    <div className="flex-1 overflow-auto px-[20px] pb-[12px] flex flex-col gap-[16px]">
      {/* Mobile Tabs with labels + counters */}
      <div className="flex flex-col gap-[8px]">
        <div className="flex items-center justify-between">
          <div className="flex gap-[2px] p-[3px] bg-[#F3F4F6] rounded-[8px] overflow-x-auto">
            {[
              { id: "data" as const, label: "Daten" },
              { id: "calls" as const, label: `Anrufe · ${contact.callHistory.length}` },
              { id: "tickets" as const, label: `Tickets · ${contact.tickets.length}` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileTab(tab.id)}
                className={`inline-flex items-center justify-center h-[40px] px-[14px] rounded-[6px] text-[13px] font-medium transition-all ${
                  mobileTab === tab.id
                    ? "bg-white text-[#0A0A0F] shadow-[0_1px_2px_rgba(10,10,15,.08)] font-semibold"
                    : "text-[#6B7280]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <Button variant="secondary" size="sm" className="h-[40px] text-[13px] gap-1.5 shrink-0">
            <Ticket className="w-4 h-4" />
            Ticket anlegen
          </Button>
        </div>
      </div>

      {mobileTab === "data" && renderLeftColumn(true)}

      {mobileTab === "calls" && <div className="flex flex-col">{renderCallHistory()}</div>}

      {mobileTab === "tickets" && (
        <div className="flex flex-col">
          {contact.tickets.map((ticket) => (
            <div
              key={ticket.id}
              className="flex items-center justify-between py-[10px] border-b border-[#F3F4F6]"
            >
              <div className="flex items-center gap-[8px]">
                <Ticket className="w-4 h-4 text-[#6B7280]" />
                <div>
                  <div className="text-[13px] font-medium text-[#0A0A0F]">{ticket.subject}</div>
                  <div className="text-[12px] text-[#6B7280]">{ticket.number}</div>
                </div>
              </div>
              <span className="inline-flex items-center h-[20px] px-[5px] rounded-[9999px] text-[10px] font-semibold bg-[#F3F4F6] text-[#374151]">
                {ticket.status}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Notes always visible on mobile */}
      {renderNotes()}
    </div>
  );

  return (
    <>
      {/* Desktop Dialog */}
      <dialog
        ref={dialogRef}
        className="hidden md:flex fixed inset-0 z-50 items-start justify-center pt-[5vh] pb-[5vh]"
        aria-modal="true"
        aria-labelledby="cdm-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      >
        <div className="fixed inset-0 bg-[rgba(10,10,15,.4)]" />
        <div className="relative w-[1040px] bg-white rounded-[16px] shadow-[0_12px_32px_rgba(10,10,15,.16)] flex flex-col z-10 max-h-[90vh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center gap-[14px] px-[24px] py-[20px_20px_16px] border-b border-[#F3F4F6]">
            <div className="w-[44px] h-[44px] rounded-full bg-[#0A0A0F] flex items-center justify-center text-white text-[16px] font-semibold shrink-0">
              {getContactInitials(contact.name)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-[10px]">
                <span
                  id="cdm-title"
                  className="text-[18px] font-semibold text-[#0A0A0F] leading-[1.3]"
                >
                  {contact.name}
                </span>
                {statusPill(contact.tone, getContactTypeLabel(contact.type))}
              </div>
            </div>
            <Button variant="secondary" size="sm" className="h-[28px] text-[13px] gap-1.5">
              <Ticket className="w-3.5 h-3.5" />
              Ticket
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="w-[44px] h-[44px] flex items-center justify-center shrink-0"
              aria-label="Schließen"
            >
              <span className="w-[36px] h-[36px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors">
                <X className="w-5 h-5 text-[#6B7280]" />
              </span>
            </button>
          </div>

          {/* Two columns */}
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] min-h-0 flex-1 overflow-hidden">
            {/* Left column */}
            <div className="px-[24px] py-[20px] border-r border-[#F3F4F6] overflow-y-auto">
              {renderLeftColumn(false)}
            </div>

            {/* Right column */}
            <div className="flex flex-col overflow-y-auto">{renderRightColumn()}</div>
          </div>

          {/* Footer */}
          <div className="flex items-center gap-[8px] px-[24px] py-[16px] border-t border-[#E5E7EB]">
            <Button
              variant="ghost"
              size="sm"
              className="h-[28px] text-[13px] gap-1.5 text-[#B91C1C]"
              onClick={() => setShowDeleteConfirm(true)}
            >
              <Trash2 className="w-3.5 h-3.5" />
              Kontakt löschen
            </Button>
            <span className="flex-1" />
            <Button variant="secondary" onClick={onClose}>
              Verwerfen
            </Button>
            <Button onClick={handleSave}>
              <Check className="w-4 h-4 mr-1.5" />
              Speichern
            </Button>
          </div>
        </div>
      </dialog>

      {/* Mobile Bottom Sheet */}
      <dialog
        ref={mobileDialogRef}
        className="md:hidden fixed inset-0 z-50"
        aria-modal="true"
        aria-labelledby="cdm-title-mobile"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      >
        <div className="fixed inset-0 bg-[rgba(10,10,15,.4)]" />
        <div className="absolute left-0 right-0 bottom-0 top-[24px] bg-white rounded-[20px_20px_0_0] shadow-[0_-8px_32px_rgba(10,10,15,.16)] flex flex-col overflow-hidden">
          <div className="flex justify-center pt-[8px]">
            <span className="w-[36px] h-[4px] rounded-[2px] bg-[#D1D5DB]" />
          </div>
          <div className="flex items-start gap-[12px] px-[20px] py-[12px_8px]">
            <div className="flex-1 min-w-0">
              <div
                id="cdm-title-mobile"
                className="text-[18px] font-semibold text-[#0A0A0F] leading-[1.3]"
              >
                {contact.name}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-[44px] h-[44px] flex items-center justify-center rounded-md hover:bg-[#F3F4F6] transition-colors shrink-0"
              aria-label="Schließen"
            >
              <X className="w-5 h-5 text-[#6B7280]" />
            </button>
          </div>

          {renderMobileContent()}

          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[8px] px-[20px] py-[12px_20px_28px] border-t border-[#E5E7EB]">
            <Button variant="secondary" onClick={onClose} fullWidth>
              Verwerfen
            </Button>
            <Button onClick={handleSave} fullWidth>
              <Check className="w-4 h-4 mr-1.5" />
              Speichern
            </Button>
          </div>
        </div>
      </dialog>

      {/* Delete confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center">
          <div className="fixed inset-0 bg-[rgba(10,10,15,.4)]" />
          <div className="relative w-[400px] bg-white rounded-[16px] shadow-[0_12px_32px_rgba(10,10,15,.16)] p-[24px] z-10">
            <div className="flex items-center gap-[8px] mb-[4px]">
              <AlertTriangle className="w-5 h-5 text-[#B91C1C]" />
              <div className="text-[18px] font-semibold text-[#0A0A0F]">Kontakt löschen?</div>
            </div>
            <p className="text-[13px] text-[#6B7280] leading-[1.45] mt-[8px]">
              Möchtest du „{contact.name}" wirklich löschen? Diese Aktion kann nicht rückgängig
              gemacht werden.
            </p>
            <div className="flex justify-end gap-[8px] mt-[16px]">
              <Button variant="secondary" onClick={() => setShowDeleteConfirm(false)}>
                Abbrechen
              </Button>
              <Button variant="danger" onClick={handleDelete}>
                Löschen
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

"use client";

export type ContactType = "practice" | "client" | "pharmacy" | "supplier" | "other";

export type AuthLevel = "none" | "consent" | "poa" | "treatment";

export type TreatmentMode = "standard" | "direct" | "block";

export interface PhoneNumber {
  id: string;
  value: string;
}

export interface KnowledgeAttribute {
  birthDate?: string;
  customerNumber?: string;
  password?: string;
  authLevel: AuthLevel;
}

export interface ContactNote {
  id: string;
  text: string;
  author: string;
  timestamp: string;
  isAi?: boolean;
}

export interface CallRecord {
  id: string;
  direction: "incoming" | "outgoing";
  title: string;
  timestamp: string;
  duration: string;
  kind: string;
  ticketLink?: string;
  hasRecording: boolean;
  hasTranscript: boolean;
}

export interface TicketRecord {
  id: string;
  number: string;
  status: string;
  subject: string;
}

export interface Contact {
  id: string;
  name: string;
  type: ContactType;
  organization?: string;
  phoneNumbers: PhoneNumber[];
  email?: string;
  address?: string;
  knowledgeAttributes: KnowledgeAttribute;
  isVerified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  note?: string;
  treatmentMode: TreatmentMode;
  directPerson?: string;
  byAi: boolean;
  lastCall?: string;
  calls: number;
  sub: string;
  tone: string;
  phone: string;
  notes: ContactNote[];
  callHistory: CallRecord[];
  tickets: TicketRecord[];
}

export const CONTACT_TYPES: { value: ContactType; label: string }[] = [
  { value: "practice", label: "Arztpraxis" },
  { value: "client", label: "Klient:in / Angehörige" },
  { value: "pharmacy", label: "Apotheke" },
  { value: "supplier", label: "Lieferant" },
  { value: "other", label: "Sonstige" },
];

export function getContactTypeLabel(value: ContactType): string {
  return CONTACT_TYPES.find((t) => t.value === value)?.label ?? value;
}

export function getContactInitials(name: string): string {
  const parts = name.split(" ").filter(Boolean);
  if (parts.length >= 2) {
    const first = parts[0] ?? "";
    const last = parts[parts.length - 1] ?? "";
    return (first.charAt(0) + last.charAt(0)).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function getContactTypeLabelFromTone(tone: string): string {
  const map: Record<string, string> = {
    info: "Arztpraxis",
    neutral: "Klient:in / Angehörige",
    sage: "Angehörige:r",
    sand: "Interessent:in",
    "slate-blue": "Apotheke",
    plum: "Kostenträger",
  };
  return map[tone] ?? tone;
}

export const AUTH_OPTIONS: { value: AuthLevel; label: string }[] = [
  { value: "none", label: "Noch nicht geprüft" },
  { value: "consent", label: "Einwilligung der Klient:in liegt vor" },
  { value: "poa", label: "Vollmacht / Betreuung hinterlegt" },
  { value: "treatment", label: "Behandlungsbezug (Praxis, Apotheke, Kasse)" },
];

export const TREATMENT_OPTIONS: {
  value: TreatmentMode;
  label: string;
  sub: string;
}[] = [
  {
    value: "standard",
    label: "Standard",
    sub: "Wird wie alle Anrufer:innen behandelt – Mira nimmt an, klärt, legt Tickets an",
  },
  {
    value: "direct",
    label: "Direkt durchstellen",
    sub: "Ohne Identitätsprüfung an eine Mitarbeiter:in weiterleiten",
  },
  {
    value: "block",
    label: "Blockieren",
    sub: "Mira legt direkt auf – keine Bearbeitung, keine Weiterleitung, kein Ticket",
  },
];

const STATUS_PILL_COLORS: Record<string, string> = {
  info: "bg-[#F3F4F6] text-[#374151]",
  success: "bg-[#D1FAE5] text-[#047857]",
  danger: "bg-[#FEE2E2] text-[#B91C1C]",
  neutral: "bg-[#F3F4F6] text-[#374151]",
  sage: "bg-[#F3F4F6] text-[#374151]",
  sand: "bg-[#F3F4F6] text-[#374151]",
  slate: "bg-[#F3F4F6] text-[#374151]",
  plum: "bg-[#F3F4F6] text-[#374151]",
};

export function statusPillColor(tone: string): string {
  return STATUS_PILL_COLORS[tone] ?? "bg-[#F3F4F6] text-[#374151]";
}

export const CONTACT_TONE_MAP: Record<ContactType, string> = {
  practice: "info",
  client: "neutral",
  pharmacy: "info",
  supplier: "info",
  other: "neutral",
};

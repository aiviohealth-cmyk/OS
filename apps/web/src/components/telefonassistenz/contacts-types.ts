"use client";

export type ContactType =
  | "practice"
  | "client"
  | "pharmacy"
  | "supplier"
  | "other";

export type AuthLevel =
  | "none"
  | "consent"
  | "poa"
  | "treatment";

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

export const CONTACT_TONE_MAP: Record<ContactType, string> = {
  practice: "info",
  client: "neutral",
  pharmacy: "info",
  supplier: "info",
  other: "neutral",
};

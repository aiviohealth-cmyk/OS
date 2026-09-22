"use client";

import { Sparkles, PhoneForwarded, Ban } from "lucide-react";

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
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    value: "standard",
    label: "Standard",
    sub: "Wird wie alle Anrufer:innen behandelt – Mira nimmt an, klärt, legt Tickets an",
    icon: Sparkles,
  },
  {
    value: "direct",
    label: "Direkt durchstellen",
    sub: "Ohne Identitätsprüfung an eine Mitarbeiter:in weiterleiten",
    icon: PhoneForwarded,
  },
  {
    value: "block",
    label: "Blockieren",
    sub: "Mira legt direkt auf – keine Bearbeitung, keine Weiterleitung, kein Ticket",
    icon: Ban,
  },
];

const STATUS_PILL_COLORS: Record<string, string> = {
  info: "bg-[#DBEAFE] text-[#1E40AF]",
  success: "bg-[#D1FAE5] text-[#047857]",
  danger: "bg-[#FEE2E2] text-[#B91C1C]",
  neutral: "bg-[#F3F4F6] text-[#374151]",
  sage: "bg-[#D1FAE5] text-[#065F46]",
  sand: "bg-[#FEF3C7] text-[#92400E]",
  slate: "bg-[#DBEAFE] text-[#1E40AF]",
  plum: "bg-[#EDE9FE] text-[#5B21B6]",
};

export function statusPillColor(tone: string): string {
  return STATUS_PILL_COLORS[tone] ?? "bg-[#DBEAFE] text-[#1E40AF]";
}

export const CONTACT_TONE_MAP: Record<ContactType, string> = {
  practice: "info",
  client: "neutral",
  pharmacy: "info",
  supplier: "info",
  other: "neutral",
};

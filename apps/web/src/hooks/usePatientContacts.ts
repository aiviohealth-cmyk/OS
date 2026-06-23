"use client";

import { apiClient } from "@/lib/api/client";
import { useCallback, useEffect, useState } from "react";

export type ContactTypeGerman =
  | "angehörige"
  | "notfallkontakt"
  | "betreuer"
  | "bevollmächtigte"
  | "gesetzlicher_betreuer";

export type ContactTypeEnglish = "family" | "other" | "legal_guardian" | "doctor" | "friend";

// Default ContactType is German for frontend use
export type ContactType = ContactTypeGerman;

export interface PatientContact {
  id: string;
  patientId: string;
  firstName: string;
  lastName: string;
  relationship: ContactType;
  phone?: string;
  email?: string;
  street?: string;
  postalCode?: string;
  city?: string;
  isEmergencyContact?: boolean;
  isLegalGuardian?: boolean;
  hasPowerOfAttorney?: boolean;
  isBillingRecipient?: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export function usePatientContacts(patientId?: string) {
  const [contacts, setContacts] = useState<PatientContact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchContacts = useCallback(async () => {
    if (!patientId) {
      setContacts([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const data = await apiClient.get<{ data?: PatientContact[] }>(
        `/api/v1/patients/${patientId}/contacts`
      );
      setContacts(data.data || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch contacts"));
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  return { contacts, isLoading, error, refetch: fetchContacts };
}

export function formatContactRelationship(
  type: ContactType | ContactTypeGerman | ContactTypeEnglish
): string {
  const mapping: Record<string, string> = {
    family: "Angehörige",
    other: "Notfallkontakt",
    legal_guardian: "Gesetzlicher Betreuer",
    doctor: "Arzt",
    friend: "Freund",
    angehörige: "Angehörige",
    notfallkontakt: "Notfallkontakt",
    betreuer: "Betreuer",
    bevollmächtigte: "Bevollmächtigte",
    gesetzlicher_betreuer: "Gesetzlicher Betreuer",
  };
  return mapping[type as string] || String(type);
}

export function germanToEnglishContactType(german: ContactTypeGerman): ContactTypeEnglish {
  const mapping: Record<ContactTypeGerman, ContactTypeEnglish> = {
    angehörige: "family",
    notfallkontakt: "other",
    betreuer: "legal_guardian",
    bevollmächtigte: "other",
    gesetzlicher_betreuer: "legal_guardian",
  };
  return mapping[german] || "other";
}

export function englishToGermanContactType(english: ContactTypeEnglish): ContactTypeGerman {
  const mapping: Record<ContactTypeEnglish, ContactTypeGerman> = {
    family: "angehörige",
    other: "notfallkontakt",
    legal_guardian: "gesetzlicher_betreuer",
    doctor: "betreuer",
    friend: "betreuer",
  };
  return mapping[english] || "betreuer";
}

"use client";

import { apiClient } from "@/lib/api/client";
import { useCallback, useEffect, useState } from "react";

export type ContactType =
  | "angehörige"
  | "notfallkontakt"
  | "betreuer"
  | "bevollmächtigte"
  | "gesetzlicher_betreuer";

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

export function formatContactRelationship(type: ContactType): string {
  const mapping: Record<ContactType, string> = {
    angehörige: "Angehörige",
    notfallkontakt: "Notfallkontakt",
    betreuer: "Betreuer",
    bevollmächtigte: "Bevollmächtigte",
    gesetzlicher_betreuer: "Gesetzlicher Betreuer",
  };
  return mapping[type] || type;
}

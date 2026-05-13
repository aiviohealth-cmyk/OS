import { useState, useEffect, useCallback } from "react";

export interface PatientContact {
  id: string;
  patientId: string;
  firstName: string;
  lastName: string;
  relationship: "family" | "friend" | "legal_guardian" | "doctor" | "other";
  phone?: string;
  email?: string;
  isPrimary: boolean;
  notes?: string;
  consentGivenAt?: string;
  createdAt: string;
  updatedAt: string;
}

export function usePatientContacts(patientId: string) {
  const [contacts, setContacts] = useState<PatientContact[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchContacts = useCallback(async () => {
    if (!patientId) return;

    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/v1/patients/${patientId}/contacts`);
      if (!response.ok) {
        throw new Error("Failed to fetch contacts");
      }
      const result = await response.json();
      setContacts(result.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const addContact = async (contact: Omit<PatientContact, "id" | "createdAt" | "updatedAt">) => {
    const response = await fetch(`/api/v1/patients/${patientId}/contacts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(contact),
    });
    if (!response.ok) {
      throw new Error("Failed to add contact");
    }
    await fetchContacts();
  };

  const updateContact = async (
    id: string,
    contact: Partial<Omit<PatientContact, "id" | "createdAt" | "updatedAt">>
  ) => {
    const response = await fetch(`/api/v1/patients/${patientId}/contacts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(contact),
    });
    if (!response.ok) {
      throw new Error("Failed to update contact");
    }
    await fetchContacts();
  };

  const deleteContact = async (id: string) => {
    const response = await fetch(`/api/v1/patients/${patientId}/contacts/${id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      throw new Error("Failed to delete contact");
    }
    await fetchContacts();
  };

  return {
    contacts,
    isLoading,
    error,
    addContact,
    updateContact,
    deleteContact,
    refetch: fetchContacts,
  };
}

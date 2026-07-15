"use client";

import { PenLine } from "lucide-react";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import {
  type ContactType,
  type ContactTypeGerman,
  type PatientContact,
  formatContactRelationship,
  usePatientContacts,
  germanToEnglishContactType,
} from "@/hooks/usePatientContacts";
import { apiClient } from "@/lib/api/client";
import { toast } from "@/components/ui/Toaster";
import { useCallback, useEffect, useId, useState } from "react";

const CONTACT_TYPES: { id: ContactTypeGerman; label: string }[] = [
  { id: "angehörige", label: "Angehörige" },
  { id: "notfallkontakt", label: "Notfallkontakt" },
  { id: "betreuer", label: "Betreuer" },
  { id: "bevollmächtigte", label: "Bevollmächtigte" },
  { id: "gesetzlicher_betreuer", label: "Gesetzlicher Betreuer" },
];

interface Props {
  patientId: string;
  addTrigger?: boolean | null;
  onAddTriggered?: () => void;
}

export function KontakteSection({ patientId, addTrigger, onAddTriggered }: Props) {
  const { contacts, isLoading, refetch } = usePatientContacts(patientId);
  const [isAdding, setIsAdding] = useState(false);
  const [editingContact, setEditingContact] = useState<PatientContact | null>(null);

  useEffect(() => {
    if (addTrigger) {
      handleAdd();
      onAddTriggered?.();
    }
  }, [addTrigger, onAddTriggered]);

  const handleAdd = useCallback(() => {
    setEditingContact(null);
    setIsAdding(true);
  }, []);

  const handleSave = async (contactData: Partial<PatientContact>) => {
    try {
      const dataToSend = {
        firstName: contactData.firstName,
        lastName: contactData.lastName,
        relationship: contactData.relationship
          ? germanToEnglishContactType(contactData.relationship as ContactTypeGerman)
          : "other",
        phone: contactData.phone || undefined,
        email: contactData.email || undefined,
        notes: contactData.notes || undefined,
        street: contactData.street || undefined,
        postalCode: contactData.postalCode || undefined,
        city: contactData.city || undefined,
        isEmergencyContact: contactData.isEmergencyContact ?? undefined,
        isLegalGuardian: contactData.isLegalGuardian ?? undefined,
        hasPowerOfAttorney: contactData.hasPowerOfAttorney ?? undefined,
        isBillingRecipient: contactData.isBillingRecipient ?? undefined,
      };
      if (editingContact) {
        await apiClient.patch(
          `/api/v1/patients/${patientId}/contacts/${editingContact.id}`,
          dataToSend
        );
      } else {
        await apiClient.post(`/api/v1/patients/${patientId}/contacts`, dataToSend);
      }
      await refetch();
      setIsAdding(false);
      setEditingContact(null);
    } catch (error) {
      console.error("Failed to save contact:", error);
      toast.error("Speichern fehlgeschlagen");
    }
  };

  const handleEdit = (contact: PatientContact) => {
    setEditingContact(contact);
    setIsAdding(false);
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingContact(null);
  };

  if (isLoading) {
    return <div className="text-sm text-gray-500">Kontakte werden geladen…</div>;
  }

  if (!contacts.length && !isAdding) {
    return (
      <div className="space-y-3">
        <div className="text-sm text-gray-500">Noch keine Kontakte eingetragen</div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {isAdding && (
        <ContactForm
          contact={null}
          patientId={patientId}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}

      <ul className="space-y-3">
        {contacts.map((contact) => (
          <li key={contact.id} className="text-sm text-gray-900">
            {editingContact?.id === contact.id ? (
              <ContactForm
                contact={contact}
                patientId={patientId}
                onSave={handleSave}
                onCancel={handleCancel}
              />
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="font-medium">
                    {contact.firstName} {contact.lastName}
                  </span>
                  <span className="text-gray-500 ml-2">
                    ({formatContactRelationship(contact.relationship)})
                  </span>
                  {contact.phone && <span className="text-gray-500 ml-1">📞 {contact.phone}</span>}
                  {contact.isBillingRecipient && (
                    <span className="ml-1 text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
                      Rechnungsempfänger
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleEdit(contact)}
                  className="flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg text-brand-ink hover:bg-[var(--brand-mist)] transition-colors"
                  aria-label="Kontakt bearbeiten"
                >
                  <PenLine className="w-3.5 h-3.5" />
                  <span className="sr-only">Bearbeiten</span>
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ContactForm({
  contact,
  patientId,
  onSave,
  onCancel,
}: {
  contact: PatientContact | null;
  patientId: string;
  onSave: (data: Partial<PatientContact>) => void;
  onCancel: () => void;
}) {
  const fieldId = useId();
  const [formData, setFormData] = useState({
    firstName: contact?.firstName || "",
    lastName: contact?.lastName || "",
    relationship: contact?.relationship || ("angehörige" as ContactType),
    phone: contact?.phone || "",
    email: contact?.email || "",
    street: contact?.street || "",
    postalCode: contact?.postalCode || "",
    city: contact?.city || "",
    isEmergencyContact: contact?.isEmergencyContact || false,
    isLegalGuardian: contact?.isLegalGuardian || false,
    hasPowerOfAttorney: contact?.hasPowerOfAttorney || false,
    isBillingRecipient: contact?.isBillingRecipient || false,
    notes: contact?.notes || "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ ...formData, patientId });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 p-3 bg-gray-50 border border-gray-200 rounded"
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${fieldId}-vorname`} className="block text-xs text-gray-500 mb-1">
            Vorname
          </label>
          <input
            id={`${fieldId}-vorname`}
            type="text"
            value={formData.firstName}
            onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
            required
          />
        </div>
        <div>
          <label htmlFor={`${fieldId}-nachname`} className="block text-xs text-gray-500 mb-1">
            Nachname
          </label>
          <input
            id={`${fieldId}-nachname`}
            type="text"
            value={formData.lastName}
            onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
            required
          />
        </div>
        <div>
          <label htmlFor={`${fieldId}-beziehung`} className="block text-xs text-gray-500 mb-1">
            Beziehung
          </label>
          <select
            id={`${fieldId}-beziehung`}
            value={formData.relationship}
            onChange={(e) =>
              setFormData({
                ...formData,
                relationship: e.target.value as ContactType,
              })
            }
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
          >
            {CONTACT_TYPES.map((type) => (
              <option key={type.id} value={type.id}>
                {type.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${fieldId}-telefon`} className="block text-xs text-gray-500 mb-1">
            Telefon
          </label>
          <input
            id={`${fieldId}-telefon`}
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
          />
        </div>
        <div>
          <label htmlFor={`${fieldId}-email`} className="block text-xs text-gray-500 mb-1">
            E-Mail
          </label>
          <input
            id={`${fieldId}-email`}
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
          />
        </div>
        <div className="col-span-2">
          {/* biome-ignore lint/a11y/noLabelWithoutControl: address group spans multiple inputs */}
          <label className="block text-xs text-gray-500 mb-1">Adresse</label>
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              value={formData.street}
              onChange={(e) => setFormData({ ...formData, street: e.target.value })}
              className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
              placeholder="Straße"
            />
            <input
              type="text"
              value={formData.postalCode}
              onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
              className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
              placeholder="PLZ"
            />
            <input
              type="text"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
              placeholder="Stadt"
            />
          </div>
        </div>
      </div>

      {/* Markers/Flags */}
      <div className="space-y-3 pt-2 border-t border-gray-200">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Marker</p>
        <ToggleSwitch
          checked={formData.isEmergencyContact}
          onCheckedChange={(v) => setFormData((prev) => ({ ...prev, isEmergencyContact: v }))}
          label="Notfallkontakt"
        />
        <ToggleSwitch
          checked={formData.isLegalGuardian}
          onCheckedChange={(v) => setFormData((prev) => ({ ...prev, isLegalGuardian: v }))}
          label="Rechtlicher Betreuer"
        />
        <ToggleSwitch
          checked={formData.hasPowerOfAttorney}
          onCheckedChange={(v) => setFormData((prev) => ({ ...prev, hasPowerOfAttorney: v }))}
          label="Hat Vollmacht"
        />
        <ToggleSwitch
          checked={formData.isBillingRecipient}
          onCheckedChange={(v) => setFormData((prev) => ({ ...prev, isBillingRecipient: v }))}
          label="Rechnungsempfänger (Selbstzahler)"
        />
      </div>

      <div className="flex items-center gap-2 pt-2">
        <button
          type="submit"
          className="px-3 py-1.5 bg-[var(--brand-ink)] text-white text-xs font-semibold rounded hover:bg-[var(--brand-slate)]"
        >
          Speichern
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 bg-gray-200 text-gray-700 text-xs font-semibold rounded hover:bg-gray-300"
        >
          Abbrechen
        </button>
      </div>
    </form>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

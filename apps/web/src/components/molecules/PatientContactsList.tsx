import {
  type ContactType,
  type PatientContact,
  usePatientContacts,
} from "@/hooks/usePatientContacts";
import { apiClient } from "@/lib/api/client";
import { useState } from "react";

interface PatientContactsListProps {
  patientId: string;
}

const RELATIONSHIP_LABELS: Record<ContactType, string> = {
  angehörige: "Angehörige/r",
  notfallkontakt: "Notfallkontakt",
  betreuer: "Betreuer/in",
  bevollmächtigte: "Bevollmächtigte/r",
  gesetzlicher_betreuer: "Gesetzliche/r Betreuer/in",
};

type EditForm = {
  id?: string;
  firstName: string;
  lastName: string;
  relationship: ContactType;
  phone: string;
  email: string;
  notes: string;
};

export function PatientContactsList({ patientId }: PatientContactsListProps) {
  const { contacts, isLoading, error, refetch } = usePatientContacts(patientId);
  const [editingContact, setEditingContact] = useState<EditForm | null>(null);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-2 border-[var(--brand-ink)] border-t-transparent rounded-full animate-spin" />
        <span className="ml-2 text-sm text-gray-500">Lade Kontakte...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
        Fehler beim Laden der Kontakte: {error.message}
      </div>
    );
  }

  const handleAdd = () => {
    setEditingContact({
      firstName: "",
      lastName: "",
      relationship: "angehörige",
      phone: "",
      email: "",
      notes: "",
    });
  };

  const handleEdit = (contact: PatientContact) => {
    setEditingContact({
      id: contact.id,
      firstName: contact.firstName,
      lastName: contact.lastName,
      relationship: contact.relationship,
      phone: contact.phone || "",
      email: contact.email || "",
      notes: contact.notes || "",
    });
  };

  const handleSave = async () => {
    if (!editingContact) return;
    try {
      const payload = {
        firstName: editingContact.firstName,
        lastName: editingContact.lastName,
        relationship: editingContact.relationship,
        phone: editingContact.phone || undefined,
        email: editingContact.email || undefined,
        notes: editingContact.notes || undefined,
      };
      if (editingContact.id) {
        await apiClient.patch(
          `/api/v1/patients/${patientId}/contacts/${editingContact.id}`,
          payload
        );
      } else {
        await apiClient.post(`/api/v1/patients/${patientId}/contacts`, payload);
      }
      setEditingContact(null);
      await refetch();
    } catch (err) {
      console.error("Failed to save contact:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (
      !confirm(
        "Möchten Sie diesen Kontakt wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
      )
    ) {
      return;
    }
    try {
      await apiClient.delete(`/api/v1/patients/${patientId}/contacts/${id}`);
      await refetch();
    } catch (err) {
      console.error("Failed to delete contact:", err);
    }
  };

  if (editingContact !== null) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
        <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
            <h3 className="text-sm font-bold text-gray-900">
              {editingContact.id ? "Kontakt bearbeiten" : "Neuer Kontakt"}
            </h3>
            <button
              type="button"
              onClick={() => setEditingContact(null)}
              className="p-1 rounded hover:bg-gray-100"
            >
              <XMarkIcon className="w-4 h-4 text-gray-500" />
            </button>
          </div>

          <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="edit-firstName"
                  className="block text-xs font-medium text-gray-700 mb-1"
                >
                  Vorname
                </label>
                <input
                  id="edit-firstName"
                  type="text"
                  value={editingContact.firstName}
                  onChange={(e) =>
                    setEditingContact((prev) => prev && { ...prev, firstName: e.target.value })
                  }
                  className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-info)]"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-lastName"
                  className="block text-xs font-medium text-gray-700 mb-1"
                >
                  Nachname
                </label>
                <input
                  id="edit-lastName"
                  type="text"
                  value={editingContact.lastName}
                  onChange={(e) =>
                    setEditingContact((prev) => prev && { ...prev, lastName: e.target.value })
                  }
                  className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-info)]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-relationship"
                className="block text-xs font-medium text-gray-700 mb-1"
              >
                Beziehung
              </label>
              <select
                id="edit-relationship"
                value={editingContact.relationship}
                onChange={(e) =>
                  setEditingContact(
                    (prev) =>
                      prev && {
                        ...prev,
                        relationship: e.target.value as ContactType,
                      }
                  )
                }
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-info)]"
              >
                {(Object.keys(RELATIONSHIP_LABELS) as ContactType[]).map((key) => (
                  <option key={key} value={key}>
                    {RELATIONSHIP_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="edit-phone"
                  className="block text-xs font-medium text-gray-700 mb-1"
                >
                  Telefon
                </label>
                <input
                  id="edit-phone"
                  type="tel"
                  value={editingContact.phone}
                  onChange={(e) =>
                    setEditingContact((prev) => prev && { ...prev, phone: e.target.value })
                  }
                  className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-info)]"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-email"
                  className="block text-xs font-medium text-gray-700 mb-1"
                >
                  E-Mail
                </label>
                <input
                  id="edit-email"
                  type="email"
                  value={editingContact.email}
                  onChange={(e) =>
                    setEditingContact((prev) => prev && { ...prev, email: e.target.value })
                  }
                  className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-info)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="edit-notes" className="block text-xs font-medium text-gray-700 mb-1">
                Notizen
              </label>
              <textarea
                id="edit-notes"
                value={editingContact.notes}
                onChange={(e) =>
                  setEditingContact((prev) => prev && { ...prev, notes: e.target.value })
                }
                rows={3}
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-info)]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 px-4 py-3 border-t border-gray-200">
            <button
              type="button"
              onClick={() => setEditingContact(null)}
              className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-3 py-1.5 text-sm font-medium text-white bg-[var(--brand-ink)] rounded hover:bg-[var(--brand-slate)]"
            >
              Speichern
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {contacts.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-sm text-gray-500">Noch keine Kontakte eingetragen</p>
          <button
            type="button"
            onClick={handleAdd}
            className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--brand-ink)] text-white text-xs font-semibold rounded-lg hover:bg-[var(--brand-slate)] transition-colors"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            Kontakt
          </button>
        </div>
      ) : (
        <>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--brand-ink)] text-white text-xs font-semibold rounded-lg hover:bg-[var(--brand-slate)] transition-colors"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              Kontakt
            </button>
          </div>
          <ul className="divide-y divide-gray-100">
            {contacts.map((contact) => (
              <ContactRow
                key={contact.id}
                contact={contact}
                onEdit={() => handleEdit(contact)}
                onDelete={() => handleDelete(contact.id)}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function ContactRow({
  contact,
  onEdit,
  onDelete,
}: {
  contact: PatientContact;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="py-3 flex items-start justify-between gap-3">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">
          {contact.firstName} {contact.lastName}
        </p>
        <p className="text-xs text-gray-500">
          {RELATIONSHIP_LABELS[contact.relationship] ?? contact.relationship}
        </p>
        {(contact.phone || contact.email) && (
          <div className="mt-1 text-xs text-gray-600">
            {contact.phone && <p>{contact.phone}</p>}
            {contact.email && <p>{contact.email}</p>}
          </div>
        )}
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onEdit}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500"
          aria-label="Bearbeiten"
        >
          <PencilIcon className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="p-1.5 rounded hover:bg-red-50 text-red-600"
          aria-label="Löschen"
        >
          <TrashIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </li>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function XMarkIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function PencilIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

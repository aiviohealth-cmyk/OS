import { useState } from "react";
import { usePatientContacts } from "@/hooks/usePatientContacts";

interface PatientContactsListProps {
  patientId: string;
}

const RELATIONSHIP_LABELS: Record<string, string> = {
  family: "Angehörige/r",
  friend: "Freund/in",
  legal_guardian: "Gesetzliche/r Betreuer/in",
  doctor: "Arzt/Ärztin",
  other: "Sonstige",
};

export function PatientContactsList({ patientId }: PatientContactsListProps) {
  const { contacts, isLoading, error, addContact, updateContact, deleteContact, refetch } =
    usePatientContacts(patientId);
  const [isEditing, setIsEditing] = useState(false);
  const [editingContact, setEditingContact] = useState<{
    id?: string;
    firstName: string;
    lastName: string;
    relationship: "family" | "friend" | "legal_guardian" | "doctor" | "other";
    phone: string;
    email: string;
    isPrimary: boolean;
    notes: string;
  } | null>(null);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <span className="ml-2 text-sm text-gray-500">Lade Kontakte...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
        Fehler beim Laden der Kontakte: {error}
      </div>
    );
  }

  const handleAdd = () => {
    setEditingContact({
      firstName: "",
      lastName: "",
      relationship: "family",
      phone: "",
      email: "",
      isPrimary: false,
      notes: "",
    });
    setIsEditing(true);
  };

  const handleEdit = (contact: (typeof contacts)[0]) => {
    setEditingContact({
      id: contact.id,
      firstName: contact.firstName,
      lastName: contact.lastName,
      relationship: contact.relationship,
      phone: contact.phone || "",
      email: contact.email || "",
      isPrimary: contact.isPrimary,
      notes: contact.notes || "",
    });
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!editingContact) return;

    try {
      if (editingContact.id) {
        await updateContact(editingContact.id, {
          firstName: editingContact.firstName,
          lastName: editingContact.lastName,
          relationship: editingContact.relationship,
          phone: editingContact.phone || undefined,
          email: editingContact.email || undefined,
          isPrimary: editingContact.isPrimary,
          notes: editingContact.notes || undefined,
        });
      } else {
        await addContact({
          patientId,
          firstName: editingContact.firstName,
          lastName: editingContact.lastName,
          relationship: editingContact.relationship,
          phone: editingContact.phone || undefined,
          email: editingContact.email || undefined,
          isPrimary: editingContact.isPrimary,
          notes: editingContact.notes || undefined,
        });
      }
      setIsEditing(false);
      setEditingContact(null);
      refetch();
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
      await deleteContact(id);
    } catch (err) {
      console.error("Failed to delete contact:", err);
    }
  };

  if (!isEditing && editingContact === null) {
    return (
      <div className="space-y-3">
        {contacts.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-gray-500">Noch keine Kontakte eingetragen</p>
            <button
              type="button"
              onClick={handleAdd}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              Kontakt hinzufügen
            </button>
          </div>
        ) : (
          <>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleAdd}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-colors"
              >
                <PlusIcon className="w-3.5 h-3.5" />
                Kontakt hinzufügen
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <h3 className="text-sm font-bold text-gray-900">
            {editingContact?.id ? "Kontakt bearbeiten" : "Neuer Kontakt"}
          </h3>
          <button
            type="button"
            onClick={() => {
              setIsEditing(false);
              setEditingContact(null);
            }}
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
                value={editingContact?.firstName || ""}
                onChange={(e) =>
                  setEditingContact((prev) =>
                    prev ? { ...prev, firstName: e.target.value } : null
                  )
                }
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                value={editingContact?.lastName || ""}
                onChange={(e) =>
                  setEditingContact((prev) => (prev ? { ...prev, lastName: e.target.value } : null))
                }
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              value={editingContact?.relationship || "family"}
              onChange={(e) => {
                const value = e.target.value as
                  | "family"
                  | "friend"
                  | "legal_guardian"
                  | "doctor"
                  | "other";
                setEditingContact((prev) => (prev ? { ...prev, relationship: value } : null));
              }}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="family">Angehörige/r</option>
              <option value="friend">Freund/in</option>
              <option value="legal_guardian">Gesetzliche/r Betreuer/in</option>
              <option value="doctor">Arzt/Ärztin</option>
              <option value="other">Sonstige</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-phone" className="block text-xs font-medium text-gray-700 mb-1">
                Telefon
              </label>
              <input
                id="edit-phone"
                type="tel"
                value={editingContact?.phone || ""}
                onChange={(e) =>
                  setEditingContact((prev) => (prev ? { ...prev, phone: e.target.value } : null))
                }
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="edit-email" className="block text-xs font-medium text-gray-700 mb-1">
                E-Mail
              </label>
              <input
                id="edit-email"
                type="email"
                value={editingContact?.email || ""}
                onChange={(e) =>
                  setEditingContact((prev) => (prev ? { ...prev, email: e.target.value } : null))
                }
                className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isPrimary"
              checked={editingContact?.isPrimary || false}
              onChange={(e) =>
                setEditingContact((prev) =>
                  prev ? { ...prev, isPrimary: e.target.checked } : null
                )
              }
              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="isPrimary" className="text-sm text-gray-700">
              Hauptkontakt
            </label>
          </div>

          <div>
            <label htmlFor="edit-notes" className="block text-xs font-medium text-gray-700 mb-1">
              Notizen
            </label>
            <textarea
              id="edit-notes"
              value={editingContact?.notes || ""}
              onChange={(e) =>
                setEditingContact((prev) => (prev ? { ...prev, notes: e.target.value } : null))
              }
              rows={3}
              className="w-full px-3 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t border-gray-200">
          <button
            type="button"
            onClick={() => {
              setIsEditing(false);
              setEditingContact(null);
            }}
            className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-gray-100 rounded hover:bg-gray-200"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
          >
            Speichern
          </button>
        </div>
      </div>
    </div>
  );
}

function ContactRow({
  contact,
  onEdit,
  onDelete,
}: {
  contact: {
    id: string;
    firstName: string;
    lastName: string;
    relationship: string;
    phone?: string;
    email?: string;
    isPrimary: boolean;
    notes?: string;
  };
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="py-3 flex items-start justify-between gap-3">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-gray-900 truncate">
            {contact.firstName} {contact.lastName}
          </p>
          {contact.isPrimary && (
            <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full font-medium">
              Haupt
            </span>
          )}
        </div>
        <p className="text-xs text-gray-500">
          {RELATIONSHIP_LABELS[contact.relationship] || contact.relationship}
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

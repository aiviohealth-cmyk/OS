"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { Card, CardContent, CardHeader } from "../molecules/Card";
import { Modal } from "../molecules/Modal";
import { useStaff, type StaffMember } from "@/hooks/useStaff";

interface StaffListProps {
  onStaffSelect?: (staffId: string) => void;
}

const PREDEFINED_QUALIFICATIONS = [
  "Altenpflege",
  "Palliativpflege",
  "Wundmanagement",
  "Grundpflege",
  "Demenzbegleitung",
  "Kinästhetik",
  "Betreuungskraft §43b",
  "Diabetes-Beratung",
  "Sturzprävention",
];

interface QualificationsEditDialogProps {
  staff: StaffMember;
  onSave: (
    id: string,
    qualifications: string[],
    licensedNurse: boolean,
    careAssistant: boolean
  ) => Promise<void>;
  onClose: () => void;
}

const QualificationsEditDialog: React.FC<QualificationsEditDialogProps> = ({
  staff,
  onSave,
  onClose,
}) => {
  const [qualifications, setQualifications] = useState<string[]>(staff.qualifications);
  const [licensedNurse, setLicensedNurse] = useState(staff.licensedNurse);
  const [careAssistant, setCareAssistant] = useState(staff.careAssistant);
  const [newQual, setNewQual] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const addQualification = (qual: string) => {
    const trimmed = qual.trim();
    if (trimmed && !qualifications.includes(trimmed)) {
      setQualifications((prev) => [...prev, trimmed]);
    }
    setNewQual("");
  };

  const removeQualification = (qual: string) => {
    setQualifications((prev) => prev.filter((q) => q !== qual));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addQualification(newQual);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(staff.id, qualifications, licensedNurse, careAssistant);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const unusedSuggestions = PREDEFINED_QUALIFICATIONS.filter((q) => !qualifications.includes(q));

  return (
    <Modal
      isOpen
      onClose={onClose}
      title={`Qualifikationen: ${staff.name}`}
      footer={
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={isSaving}>
            Abbrechen
          </Button>
          <Button size="sm" isLoading={isSaving} onClick={handleSave}>
            Speichern
          </Button>
        </div>
      }
    >
      {/* Role toggles */}
      <div className="mb-4">
        <p className="text-caption text-slate-600 dark:text-slate-400 mb-2 font-medium">Rolle</p>
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setLicensedNurse((v) => !v)}
            aria-pressed={licensedNurse}
            className={`px-3 py-1.5 rounded text-sm font-semibold transition-colors ${
              licensedNurse
                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 ring-2 ring-green-400"
                : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400"
            }`}
          >
            Pflegefachkraft
          </button>
          <button
            type="button"
            onClick={() => setCareAssistant((v) => !v)}
            aria-pressed={careAssistant}
            className={`px-3 py-1.5 rounded text-sm font-semibold transition-colors ${
              careAssistant
                ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 ring-2 ring-blue-400"
                : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400"
            }`}
          >
            Pflegehelfer
          </button>
        </div>
      </div>

      {/* Current qualifications */}
      <div className="mb-4">
        <p className="text-caption text-slate-600 dark:text-slate-400 mb-2 font-medium">
          Weitere Qualifikationen
        </p>
        {qualifications.length > 0 ? (
          <div className="flex flex-wrap gap-2 mb-2">
            {qualifications.map((q) => (
              <span
                key={q}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded"
              >
                {q}
                <button
                  type="button"
                  onClick={() => removeQualification(q)}
                  className="ml-0.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors leading-none"
                  aria-label={`${q} entfernen`}
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-caption text-slate-400 dark:text-slate-500 italic mb-2">
            Keine weiteren Qualifikationen
          </p>
        )}
      </div>

      {/* Add qualification input */}
      <div className="mb-4">
        <div className="flex gap-2">
          <Input
            id="new-qualification"
            type="text"
            placeholder="Neue Qualifikation eingeben..."
            value={newQual}
            onChange={(e) => setNewQual(e.target.value)}
            onKeyDown={handleKeyDown}
            className="flex-1"
          />
          <Button
            size="sm"
            variant="secondary"
            onClick={() => addQualification(newQual)}
            disabled={!newQual.trim()}
            aria-label="Qualifikation hinzufügen"
          >
            +
          </Button>
        </div>
      </div>

      {/* Suggestions */}
      {unusedSuggestions.length > 0 && (
        <div>
          <p className="text-caption text-slate-600 dark:text-slate-400 mb-2 font-medium">
            Vorschläge
          </p>
          <div className="flex flex-wrap gap-2">
            {unusedSuggestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => addQualification(q)}
                className="px-2 py-1 text-xs border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 rounded hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                + {q}
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
};

const StaffListImpl: React.FC<StaffListProps> = ({ onStaffSelect }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const { staff, filteredStaff, isLoading, updateQualifications } = useStaff(searchQuery);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <h1 className="text-h2 font-bold mb-3">Mitarbeitende</h1>

        {/* Search */}
        <Input
          id="staff-search"
          type="text"
          placeholder="Nach Name oder Qualifikation suchen..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="mb-2"
        />
      </div>

      {/* Content */}
      <div className="px-4 py-4 space-y-4">
        {/* Count */}
        <div className="flex items-center justify-between">
          <p className="text-caption text-slate-600 dark:text-slate-400">
            {filteredStaff.length} von {staff.length} Mitarbeitende
          </p>
          <Link href="/mitarbeitende/import">
            <Button size="sm" variant="secondary">
              Importieren
            </Button>
          </Link>
        </div>

        {/* Staff List */}
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-body text-slate-600 dark:text-slate-400">Wird geladen...</p>
          </div>
        ) : filteredStaff.length > 0 ? (
          <div className="space-y-3">
            {filteredStaff.map((member) => (
              <Card key={member.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <h3 className="text-h3 font-semibold">{member.name}</h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingStaff(member)}
                        className="text-sm text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        aria-label={`Qualifikationen von ${member.name} bearbeiten`}
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        onClick={() => onStaffSelect?.(member.id)}
                        className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        Auswählen
                      </button>
                    </div>
                  </div>
                  <p className="text-body text-slate-600 dark:text-slate-400">{member.title}</p>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2">
                    {member.licensedNurse && (
                      <span className="inline-block px-2 py-1 text-xs font-semibold bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded">
                        Pflegefachkraft
                      </span>
                    )}
                    {member.careAssistant && (
                      <span className="inline-block px-2 py-1 text-xs font-semibold bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded">
                        Pflegehelfer
                      </span>
                    )}
                    {member.qualifications.map((q) => (
                      <span
                        key={q}
                        className="inline-block px-2 py-1 text-xs bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded"
                      >
                        {q}
                      </span>
                    ))}
                    {!member.licensedNurse &&
                      !member.careAssistant &&
                      member.qualifications.length === 0 && (
                        <span className="text-caption text-slate-400 dark:text-slate-500 italic">
                          Keine Qualifikationen hinterlegt
                        </span>
                      )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-body text-slate-600 dark:text-slate-400 mb-3">
              {searchQuery ? "Keine Mitarbeitenden gefunden" : "Keine Mitarbeitenden vorhanden"}
            </p>
            {searchQuery && (
              <Button size="sm" variant="secondary" onClick={() => setSearchQuery("")}>
                Suche zurücksetzen
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Qualifications edit dialog */}
      {editingStaff && (
        <QualificationsEditDialog
          staff={editingStaff}
          onSave={updateQualifications}
          onClose={() => setEditingStaff(null)}
        />
      )}
    </div>
  );
};

StaffListImpl.displayName = "StaffList";

class StaffListErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 p-4">
          <div className="text-center">
            <h2 className="text-h2 font-bold text-slate-900 dark:text-slate-50 mb-2">
              Ein Fehler ist aufgetreten
            </h2>
            <p className="text-body text-slate-600 dark:text-slate-400">
              Die Mitarbeitendenliste konnte nicht geladen werden.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const StaffListWithErrorBoundary: React.FC<StaffListProps> = (props) => (
  <StaffListErrorBoundary>
    <StaffListImpl {...props} />
  </StaffListErrorBoundary>
);

export { StaffListWithErrorBoundary as StaffList };

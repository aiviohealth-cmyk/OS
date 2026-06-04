"use client";

import InviteStaffModal from "@/components/mitarbeitende/InviteStaffModal";
import { type StaffMember, useStaff } from "@/hooks/useStaff";
import { Pencil, UserPlus } from "lucide-react";
import React, { useState } from "react";
import { Button } from "../atoms/Button";
import { SortIcon } from "../ui/sort/SortIcon";
import { Input } from "../atoms/Input";
import { Card, CardContent, CardHeader } from "../molecules/Card";
import { Modal } from "../molecules/Modal";
import { Avatar } from "../ui/Avatar";
import { QPill } from "../ui/QPill";
import { StatusPill } from "../ui/StatusPill";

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
        <p className="text-caption text-gray-600 dark:text-gray-400 mb-2 font-medium">Rolle</p>
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setLicensedNurse((v) => !v)}
            aria-pressed={licensedNurse}
            className="min-h-[44px] px-3 py-1.5 rounded text-sm font-semibold transition-colors"
            style={{
              backgroundColor: licensedNurse ? "var(--q-fachkraft)" : "var(--gray-100)",
              color: licensedNurse ? "var(--white)" : "var(--gray-500)",
            }}
          >
            Fachkraft
          </button>
          <button
            type="button"
            onClick={() => setCareAssistant((v) => !v)}
            aria-pressed={careAssistant}
            className="min-h-[44px] px-3 py-1.5 rounded text-sm font-semibold transition-colors"
            style={{
              backgroundColor: careAssistant ? "var(--q-hilfskraft)" : "var(--gray-100)",
              color: careAssistant ? "var(--white)" : "var(--gray-500)",
            }}
          >
            Hilfskraft
          </button>
        </div>
      </div>

      {/* Current qualifications */}
      <div className="mb-4">
        <p className="text-caption text-gray-600 dark:text-gray-400 mb-2 font-medium">
          Weitere Qualifikationen
        </p>
        {qualifications.length > 0 ? (
          <div className="flex flex-wrap gap-2 mb-2">
            {qualifications.map((q) => (
              <span
                key={q}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded"
                style={{
                  backgroundColor: "var(--q-verwaltung-tint)",
                  color: "var(--q-verwaltung)",
                }}
              >
                {q}
                <button
                  type="button"
                  onClick={() => removeQualification(q)}
                  className="ml-0.5 text-gray-400 hover:text-[var(--color-danger)] dark:hover:text-red-400 transition-colors leading-none"
                  aria-label={`${q} entfernen`}
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-caption text-gray-400 dark:text-gray-500 italic mb-2">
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
          <p className="text-caption text-gray-600 dark:text-gray-400 mb-2 font-medium">
            Vorschläge
          </p>
          <div className="flex flex-wrap gap-2">
            {unusedSuggestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => addQualification(q)}
                className="px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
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
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invitedEmails, setInvitedEmails] = useState<string[]>([]);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | null>(null);
  const { staff, filteredStaff, isLoading, updateQualifications } = useStaff(searchQuery);

  const sortedAndFilteredStaff = React.useMemo(() => {
    if (!sortDirection) return filteredStaff;
    const sorted = [...filteredStaff].sort((a, b) =>
      sortDirection === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
    );
    return sorted;
  }, [filteredStaff, sortDirection]);

  const handleSortToggle = () => {
    setSortDirection((prev) => {
      if (prev === null) return "asc";
      if (prev === "asc") return "desc";
      return null;
    });
  };

  function handleInvited(email: string) {
    setInvitedEmails((prev) => [...prev, email]);
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      {inviteOpen && (
        <InviteStaffModal onClose={() => setInviteOpen(false)} onInvited={handleInvited} />
      )}

      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-h2 font-bold flex items-center gap-2">Mitarbeitende</h1>
          <button
            type="button"
            onClick={handleSortToggle}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Sortieren"
          >
            <SortIcon direction={sortDirection} />
          </button>
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] bg-[var(--brand-ink)] text-white text-sm font-medium rounded-lg hover:bg-[var(--brand-slate)] active:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
          >
            <UserPlus className="w-4 h-4" />
            Einladen
          </button>
        </div>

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
        {/* Pending invites banner */}
        {invitedEmails.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800">
            <strong>
              {invitedEmails.length} Einladung
              {invitedEmails.length > 1 ? "en" : ""} ausstehend
            </strong>{" "}
            – E-Mail-Zustellung nach DNS-Konfiguration.
          </div>
        )}

        {/* Count */}
        <div className="flex items-center justify-between">
          <p className="text-caption text-gray-600 dark:text-gray-400">
            {sortedAndFilteredStaff.length} von {staff.length} Mitarbeitende
          </p>
        </div>

        {/* Staff List */}
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-body text-gray-600 dark:text-gray-400">Wird geladen...</p>
          </div>
        ) : sortedAndFilteredStaff.length > 0 ? (
          <div className="space-y-3">
            {sortedAndFilteredStaff.map((member) => (
              <Card key={member.id} hoverable className="mb-3">
                <CardHeader className="pb-2">
                  <div className="flex items-start gap-3">
                    <Avatar name={member.name} size="md" />
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <h3 className="text-h3 font-semibold">{member.name}</h3>
                        <div className="flex items-center gap-2">
                          <StatusPill status={member.active ? "active" : "inactive"} size="sm" />

                          <button
                            type="button"
                            onClick={() => setEditingStaff(member)}
                            className="text-sm text-gray-500 dark:text-gray-400 hover:text-[var(--brand-ink)] dark:hover:text-gray-400 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                            aria-label={`Qualifikationen von ${member.name} bearbeiten`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onStaffSelect?.(member.id)}
                            className="text-sm text-[var(--brand-ink)] dark:text-gray-400 hover:underline min-h-[44px] min-w-[44px] flex items-center justify-center"
                            aria-label="Mitarbeiter auswählen"
                          >
                            Auswählen
                          </button>
                        </div>
                      </div>
                      <p className="text-body text-gray-600 dark:text-gray-400">{member.title}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2 items-center">
                    {member.licensedNurse && <QPill qualification="fachkraft" size="pill" />}
                    {member.careAssistant && <QPill qualification="hilfskraft" size="pill" />}
                    {member.role && (
                      <span
                        className="inline-flex items-center px-2 py-1 rounded text-xs font-medium"
                        style={{
                          backgroundColor:
                            member.role === "GF"
                              ? "var(--brand-slate)"
                              : member.role === "PDL"
                                ? "var(--brand-ink)"
                                : "var(--q-fachkraft)",
                          color: "var(--white)",
                        }}
                      >
                        {member.role}
                      </span>
                    )}
                    {member.qualifications.map((q) => (
                      <span
                        key={q}
                        className="inline-flex items-center px-2 py-0.5 rounded text-xs border border-neutral-200 bg-neutral-50 text-neutral-700"
                      >
                        {q}
                      </span>
                    ))}
                    {!member.licensedNurse &&
                      !member.careAssistant &&
                      member.qualifications.length === 0 && (
                        <span className="text-caption text-gray-400 dark:text-gray-500 italic">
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
            <p className="text-body text-gray-600 dark:text-gray-400 mb-3">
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
        <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 p-4">
          <div className="text-center">
            <h2 className="text-h2 font-bold text-gray-900 dark:text-gray-50 mb-2">
              Ein Fehler ist aufgetreten
            </h2>
            <p className="text-body text-gray-600 dark:text-gray-400">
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

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";
import { PatientCard } from "../organisms/PatientCard";
import { CreatePatientModal } from "./CreatePatientModal";
import { usePatients } from "@/hooks/usePatients";

interface PatientListProps {
  onPatientSelect?: (patientId: string) => void;
}

const PatientListImpl: React.FC<PatientListProps> = ({ onPatientSelect }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const { patients, filteredPatients: filtered, isLoading } = usePatients(searchQuery);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const router = useRouter();

  const filteredPatients = filtered;

  const handleSelect = (patientId: string) => {
    if (onPatientSelect) {
      onPatientSelect(patientId);
    } else {
      router.push(`/patients/${patientId}`);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <h1 className="text-h2 font-bold mb-3">Stammdaten</h1>

        {/* Search */}
        <Input
          id="patient-search"
          type="text"
          placeholder="Nach Name, Adresse oder Kasse suchen..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="mb-2"
        />
      </div>

      {/* Content */}
      <div className="px-4 py-4 space-y-4">
        {/* Patient Count */}
        <div className="flex items-center justify-between">
          <p className="text-caption text-slate-600 dark:text-slate-400">
            {filteredPatients.length} von {patients.length} Klienten
          </p>
          <div className="flex items-center gap-2">
            <Link href="/patients/import">
              <Button size="sm" variant="secondary">
                Importieren
              </Button>
            </Link>
            <Button size="sm" onClick={() => setShowCreateModal(true)}>
              + Klient anlegen
            </Button>
          </div>
        </div>

        {/* Patient List */}
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-body text-slate-600 dark:text-slate-400">Wird geladen...</p>
          </div>
        ) : filteredPatients.length > 0 ? (
          <div className="space-y-3">
            {filteredPatients.map((patient) => (
              <PatientCard
                key={patient.id}
                patient={patient}
                onSelect={() => handleSelect(patient.id)}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-body text-slate-600 dark:text-slate-400 mb-3">
              {searchQuery ? "Keine Klienten gefunden" : "Noch keine Klienten vorhanden"}
            </p>
            {searchQuery ? (
              <Button size="sm" variant="secondary" onClick={() => setSearchQuery("")}>
                Suche zurücksetzen
              </Button>
            ) : (
              <Button size="sm" onClick={() => setShowCreateModal(true)}>
                Ersten Klient anlegen
              </Button>
            )}
          </div>
        )}
      </div>

      <CreatePatientModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  );
};

PatientListImpl.displayName = "PatientList";

class PatientListErrorBoundary extends React.Component<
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
              Die Patientenliste konnte nicht geladen werden.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

const PatientListWithErrorBoundary: React.FC<PatientListProps> = (props) => (
  <PatientListErrorBoundary>
    <PatientListImpl {...props} />
  </PatientListErrorBoundary>
);

export { PatientListWithErrorBoundary as PatientList };

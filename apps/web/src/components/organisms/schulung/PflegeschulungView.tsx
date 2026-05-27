"use client";

import { useState } from "react";
import { PflegeschulungForm } from "./PflegeschulungForm";
import { PflegeschulungList } from "./PflegeschulungList";

interface PflegeschulungViewProps {
  patientId: string;
}

export function PflegeschulungView({ patientId }: PflegeschulungViewProps) {
  const [showForm, setShowForm] = useState(false);

  const handleSuccess = () => {
    setShowForm(false);
  };

  return (
    <div className="space-y-4">
      {showForm ? (
        <PflegeschulungForm
          patientId={patientId}
          onSuccess={handleSuccess}
          onCancel={() => setShowForm(false)}
        />
      ) : (
        <PflegeschulungList patientId={patientId} onAdd={() => setShowForm(true)} />
      )}
    </div>
  );
}

"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { ClipboardList } from "lucide-react";

interface LnwTabProps {
  patientId: string;
}

export function LnwTab({ patientId }: LnwTabProps) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Leistungsnachweise</h3>
        <p className="text-sm text-gray-500">
          Übersicht der erbrachten Leistungen für diesen Klienten
        </p>
        <EmptyState
          emptyStateType="first-use"
          icon={ClipboardList}
          title="Starte deinen ersten Leistungsnachweis"
          description="Dokumentiere hier deine erbrachten Leistungen."
          action={{
            label: "Nachweis erfassen",
            onClick: () => {
              // TODO: Backend route for "Nachweis erfassen" needed
            },
            disabled: true,
          }}
          secondaryAction={{
            label: "Demo-Daten",
            variant: "secondary",
            onClick: () => {
              // TODO: Backend route for demo data needed
            },
            disabled: true,
          }}
        />
      </div>
    </div>
  );
}

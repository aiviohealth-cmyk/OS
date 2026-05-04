import type React from "react";
import { VisitCard } from "./VisitCard";

export interface Visit {
  id: string;
  patientName: string;
  patientAddress: string;
  plannedStart?: string;
  plannedDurationMin?: number;
  actualStart?: string;
  actualEnd?: string;
  status: "pending" | "active" | "completed" | "late";
  services: string[];
  mapLink?: string;
}

interface VisitListProps {
  visits: Visit[];
  onCheckIn: (visitId: string) => void | Promise<void>;
  onCheckOut?: (visitId: string) => void | Promise<void>;
  loadingVisitId?: string | null;
}

export const VisitList: React.FC<VisitListProps> = ({
  visits,
  onCheckIn,
  onCheckOut,
  loadingVisitId,
}) => {
  if (visits.length === 0) {
    return (
      <div className="px-4 sm:px-6 py-12 text-center">
        <p className="text-body text-slate-500 dark:text-slate-400">
          Keine Besuche für heute geplant.
        </p>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 py-4 space-y-3">
      {visits.map((visit) => (
        <VisitCard
          key={visit.id}
          id={visit.id}
          patientName={visit.patientName}
          patientAddress={visit.patientAddress}
          plannedStart={visit.plannedStart}
          plannedDurationMin={visit.plannedDurationMin}
          actualStart={visit.actualStart}
          actualEnd={visit.actualEnd}
          status={visit.status}
          services={visit.services}
          onCheckIn={() => onCheckIn(visit.id)}
          onCheckOut={() => onCheckOut?.(visit.id)}
          isLoading={loadingVisitId === visit.id}
        />
      ))}
    </div>
  );
};

VisitList.displayName = "VisitList";

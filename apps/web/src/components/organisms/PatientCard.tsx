import type { Patient } from "@/hooks/usePatients";
import type React from "react";
import { Badge } from "../atoms/Badge";
import { Button } from "../atoms/Button";
import { Card, CardContent, CardFooter } from "../molecules/Card";
import { HkpStatusBadge } from "../molecules/HkpStatusBadge";

interface PatientCardProps {
  patient: Patient;
  onSelect?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const PatientCard: React.FC<PatientCardProps> = ({
  patient,
  onSelect,
  onEdit,
  onDelete,
}) => {
  const age = new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear();

  const careLevelColors: Record<string, "info" | "warning" | "error"> = {
    "Stufe 1": "info",
    "Stufe 2": "info",
    "Stufe 3": "warning",
    "Stufe 4": "warning",
    "Stufe 5": "error",
  };

  return (
    <button
      type="button"
      onClick={onSelect}
      className="w-full text-left transition-all"
      aria-pressed={false}
    >
      <Card interactive hoverable className="transition-all">
        <CardContent className="py-4">
          <div className="space-y-3">
            {/* Name and Age */}
            <div>
              <h3 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
                {patient.name}
              </h3>
              <p className="text-caption text-slate-600 dark:text-slate-400 mt-1">
                {age} Jahre • {patient.dateOfBirth}
              </p>
            </div>

            {/* Address */}
            <div>
              <p className="text-caption text-slate-600 dark:text-slate-400">
                📍 {patient.address}
              </p>
              {patient.phone && (
                <p className="text-caption text-slate-600 dark:text-slate-400">
                  📞 {patient.phone}
                </p>
              )}
            </div>

            {/* Care Level and Insurance */}
            <div className="flex gap-2 flex-wrap items-center">
              {patient.careLevel && (
                <Badge variant={careLevelColors[patient.careLevel]} size="sm">
                  {patient.careLevel}
                </Badge>
              )}
              {patient.insurance && (
                <Badge variant="default" size="sm">
                  {patient.insurance}
                </Badge>
              )}
              <HkpStatusBadge patientId={patient.id} size="sm" />
            </div>

            {/* Conditions */}
            {patient.primaryConditions && patient.primaryConditions.length > 0 && (
              <div>
                <p className="text-caption font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Hauptdiagnosen:
                </p>
                <p className="text-caption text-slate-600 dark:text-slate-400">
                  {patient.primaryConditions.join(", ")}
                </p>
              </div>
            )}

            {/* Notes */}
            {patient.notes && (
              <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
                <p className="text-caption text-slate-700 dark:text-slate-300">{patient.notes}</p>
              </div>
            )}
          </div>
        </CardContent>

        {/* Action Footer */}
        {(onEdit || onDelete) && (
          <CardFooter className="flex gap-2 justify-end">
            {onEdit && (
              <Button
                size="sm"
                variant="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit();
                }}
              >
                Bearbeiten
              </Button>
            )}
            {onDelete && (
              <Button
                size="sm"
                variant="danger"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
              >
                Löschen
              </Button>
            )}
          </CardFooter>
        )}
      </Card>
    </button>
  );
};

PatientCard.displayName = "PatientCard";

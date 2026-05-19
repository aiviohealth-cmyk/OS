"use client";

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
        <div className="mt-4 p-4 bg-gray-50 rounded-lg text-center">
          <p className="text-sm text-gray-600">Keine Nachweise vorhanden</p>
        </div>
      </div>
    </div>
  );
}

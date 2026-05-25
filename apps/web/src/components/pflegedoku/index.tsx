"use client";

export function SisActive({ patientId }: { patientId: string }) {
  return (
    <div className="p-4 text-sm text-gray-500">
      SIS-Einschätzung für Patient {patientId} (coming soon)
    </div>
  );
}

export function MassnahmenTab({ patientId }: { patientId: string }) {
  return (
    <div className="p-4 text-sm text-gray-500">
      Maßnahmenplanung für Patient {patientId} (coming soon)
    </div>
  );
}

export function PflegeberichteTab({ patientId }: { patientId: string }) {
  return (
    <div className="p-4 text-sm text-gray-500">
      Pflegeberichte für Patient {patientId} (coming soon)
    </div>
  );
}

export function LnwTab({ patientId }: { patientId: string }) {
  return (
    <div className="p-4 text-sm text-gray-500">
      Leistungsnachweis für Patient {patientId} (coming soon)
    </div>
  );
}

export function VitalwerteTab({ patientId }: { patientId: string }) {
  return (
    <div className="p-4 text-sm text-gray-500">
      Vitalwerte für Patient {patientId} (coming soon)
    </div>
  );
}

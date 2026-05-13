"use client";

import { useDoctors, formatDoctorName } from "@/hooks/useDoctors";

interface Props {
  clientId: string;
}

export function ÄrzteSection({ clientId: _clientId }: Props) {
  const { doctors, isLoading } = useDoctors();

  if (isLoading) {
    return <div className="text-sm text-gray-500">Ärzte werden geladen…</div>;
  }

  if (!doctors.length) {
    return <div className="text-sm text-gray-500">Keine Ärzte eingetragen</div>;
  }

  return (
    <ul className="space-y-2">
      {doctors.map((doctor) => (
        <li key={doctor.id} className="text-sm text-gray-900">
          <span className="font-medium">{formatDoctorName(doctor)}</span>
          {doctor.practiceName && (
            <span className="text-gray-500 ml-1">– {doctor.practiceName}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

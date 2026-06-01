"use client";

import { useRouter } from "next/navigation";

interface LogbookEntryCardProps {
  entry: {
    id: string;
    vehicleName: string;
    userName: string;
    startedAt: string;
    startLocation?: string;
    endLocation?: string;
    purpose?: string;
    reason: string;
    status: string;
    startMileage: number | null;
    endMileage: number | null;
  };
}

export function LogbookEntryCard({ entry }: LogbookEntryCardProps) {
  const router = useRouter();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400";
      case "completed":
        return "bg-gray-100 text-[var(--brand-slate)] dark:bg-gray-900/30 dark:text-gray-400";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400";
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "active":
        return "Aktiv";
      case "completed":
        return "Abgeschlossen";
      default:
        return "Storniert";
    }
  };

  const getReasonText = (reason: string) => {
    switch (reason) {
      case "tour":
        return "Tour";
      case "maintenance":
        return "Wartung";
      case "private_use":
        return "Privat";
      default:
        return "Sonstiges";
    }
  };

  return (
    <button
      type="button"
      onClick={() => router.push(`/fahrtenbuch/${entry.id}`)}
      className="w-full text-left bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
    >
      <div className="flex justify-between items-start mb-3">
        <div>
          <h3 className="font-medium text-gray-900 dark:text-gray-50">
            {entry.startLocation} → {entry.endLocation || "Offen"}
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {entry.purpose || entry.userName}
          </p>
        </div>
        <span className={`px-2 py-1 rounded text-xs ${getStatusColor(entry.status)}`}>
          {getStatusText(entry.status)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm">
        <div>
          <span className="text-gray-500 dark:text-gray-400">Datum:</span>
          <span className="ml-2 text-gray-900 dark:text-gray-50">
            {new Date(entry.startedAt).toLocaleDateString("de-DE")}
          </span>
        </div>
        <div>
          <span className="text-gray-500 dark:text-gray-400">Fahrzeug:</span>
          <span className="ml-2 text-gray-900 dark:text-gray-50">{entry.vehicleName}</span>
        </div>
        <div>
          <span className="text-gray-500 dark:text-gray-400">km:</span>
          <span className="ml-2 text-gray-900 dark:text-gray-50">
            {entry.startMileage ?? "-"} {entry.endMileage ? `→ ${entry.endMileage}` : ""}
          </span>
        </div>
        <div>
          <span className="text-gray-500 dark:text-gray-400">Grund:</span>
          <span className="ml-2 text-gray-900 dark:text-gray-50">
            {getReasonText(entry.reason)}
          </span>
        </div>
      </div>
    </button>
  );
}

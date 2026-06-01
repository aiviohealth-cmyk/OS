"use client";

import { useState } from "react";
function CheckIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

interface DnqpUeberleitungChecklisteProps {
  patientId: string;
  onComplete: () => void;
  onBack: () => void;
}

export function DnqpUeberleitungCheckliste({
  patientId,
  onComplete,
  onBack,
}: DnqpUeberleitungChecklisteProps) {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    hausarztKontakt: false,
    pflegeplanErstellt: false,
    hkpvStatus: false,
    dokumenteKomplett: false,
    sicherheitscheck: false,
  });

  const checklistItems = [
    {
      id: "hausarztKontakt",
      title: "Hausarzt-Kontakt aufgenommen",
      description: "Hausarzt wurde kontaktiert und über die Überleitung informiert",
    },
    {
      id: "pflegeplanErstellt",
      title: "Pflegeplan erstellt",
      description: "Erster Pflegeplan basierend auf der Überleitungsanalyse angelegt",
    },
    {
      id: "hkpvStatus",
      title: "HKP-Verordnung geprüft",
      description: "HKP-Verordnung auf Vollständigkeit und Gültigkeit überprüft",
    },
    {
      id: "dokumenteKomplett",
      title: "Dokumente vollständig",
      description: "Alle erforderlichen Dokumente für die Überleitung vorhanden",
    },
    {
      id: "sicherheitscheck",
      title: "Sicherheitscheck durchgeführt",
      description:
        "Sicherheitsrelevante Aspekte wie Medikation, Sturzgefahr, Dekubitusrisiko bewertet",
    },
  ];

  const allChecked = Object.values(checkedItems).every(Boolean);

  const handleToggle = (id: string) => {
    setCheckedItems((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleComplete = () => {
    if (allChecked) {
      onComplete();
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Schritt 3: DNQP-Überleitung Checkliste</h3>

      <div className="bg-[var(--brand-mist)] p-3 rounded-md">
        <p className="text-sm text-[var(--brand-ink)]">
          <strong>Hinweis:</strong> Bevor die Überleitung abgeschlossen werden kann, müssen alle
          Punkte der Checkliste erfüllt sein.
        </p>
      </div>

      <div className="space-y-3">
        {checklistItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className="flex items-start p-3 w-full text-left bg-white border border-gray-200 rounded-md hover:bg-gray-50 cursor-pointer"
            onClick={() => handleToggle(item.id)}
          >
            <div
              className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center mr-3 mt-0.5 ${
                checkedItems[item.id] ? "bg-green-500 border-green-500" : "border-gray-300"
              }`}
            >
              {checkedItems[item.id] && <CheckIcon className="w-3 h-3 text-white" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900">{item.title}</p>
              <p className="text-sm text-gray-500">{item.description}</p>
            </div>
          </button>
        ))}
      </div>

      <div className="flex justify-between pt-4">
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          Zurück
        </button>
        <button
          type="button"
          onClick={handleComplete}
          disabled={!allChecked}
          className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {allChecked ? "Checkliste abschließen" : "Alle Punkte auswählen"}
        </button>
      </div>
    </div>
  );
}

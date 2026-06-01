"use client";

import { useState } from "react";
import { BiographyView } from "./BiographyView";
import { BiographyEdit } from "./BiographyEdit";
import { DemenzbogenForm } from "./DemenzbogenForm";

interface BiografieTabProps {
  patientId: string;
}

export function BiografieTab({ patientId }: BiografieTabProps) {
  const [view, setView] = useState<"view" | "edit_biography" | "edit_demenzbogen">("view");

  return (
    <div className="space-y-4">
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex gap-4">
          <button
            type="button"
            onClick={() => setView("view")}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
              view === "view"
                ? "border-[var(--brand-ink)] text-[var(--brand-ink)]"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Biografie
          </button>
          <button
            type="button"
            onClick={() => setView("edit_demenzbogen")}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
              view === "edit_demenzbogen"
                ? "border-[var(--brand-ink)] text-[var(--brand-ink)]"
                : "border-transparent text-gray-500 hover:text-gray-700"
            }`}
          >
            Demenzbogen
          </button>
        </nav>
      </div>

      <div>
        {view === "view" && (
          <BiographyView clientId={patientId} onEdit={() => setView("edit_biography")} />
        )}
        {view === "edit_biography" && (
          <BiographyEdit
            clientId={patientId}
            onSave={() => setView("view")}
            onCancel={() => setView("view")}
          />
        )}
        {view === "edit_demenzbogen" && (
          <DemenzbogenForm clientId={patientId} onSuccess={() => setView("view")} />
        )}
      </div>
    </div>
  );
}

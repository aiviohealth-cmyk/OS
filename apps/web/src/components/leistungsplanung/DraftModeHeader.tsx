"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { useState } from "react";

interface DraftModeHeaderProps {
  planId: string;
  status: "draft" | "active" | "archived";
  lastModified?: string;
  validFrom?: string;
  onActivate: () => void;
  onDiscard: () => void;
  onCreateNewDraft: () => void;
}

export function DraftModeHeader({
  planId,
  status,
  lastModified,
  validFrom,
  onActivate,
  onDiscard,
  onCreateNewDraft,
}: DraftModeHeaderProps) {
  const [showActivateDialog, setShowActivateDialog] = useState(false);

  const handleActivate = () => {
    setShowActivateDialog(true);
  };

  const confirmActivate = () => {
    onActivate();
    setShowActivateDialog(false);
  };

  const lastModifiedText = lastModified
    ? new Date(lastModified).toLocaleString("de-DE", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  if (status === "active") {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-green-900">
              Aktiver Plan (gültig ab{" "}
              {validFrom ? new Date(validFrom).toLocaleDateString("de-DE") : "unbekannt"})
            </h3>
            <p className="text-sm text-green-700 mt-1">
              Dieser Plan ist aktiv und wird für die Planung verwendet.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateNewDraft}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-medium text-sm"
          >
            + Entwurf
          </button>
        </div>
      </div>
    );
  }

  if (status === "archived") {
    return (
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-4">
        <h3 className="font-semibold text-gray-900">Plan archiviert</h3>
        <p className="text-sm text-gray-600 mt-1">
          Dieser Plan ist archiviert und kann nicht bearbeitet werden.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="bg-[var(--brand-mist)] border border-[var(--brand-mist)] rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-[var(--brand-ink)]">Entwurf v2</h3>
            <p className="text-sm text-[var(--brand-ink)] mt-1">
              Letzte Änderung: {lastModifiedText || "heute"}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onDiscard}
              className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors font-medium text-sm"
            >
              Verwerfen
            </button>
            <button
              type="button"
              onClick={handleActivate}
              className="px-4 py-2 bg-[var(--brand-ink)] text-white rounded-md hover:bg-[var(--brand-slate)] transition-colors font-medium text-sm"
            >
              Plan aktivieren ▶
            </button>
          </div>
        </div>
      </div>

      {showActivateDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <BackdropOverlay onClick={() => setShowActivateDialog(false)} />
          <div className="relative z-10 bg-white rounded-lg shadow-2xl p-6 max-w-md">
            <h3 className="text-lg font-semibold mb-3">Plan aktivieren?</h3>
            <p className="text-gray-600 mb-6">
              Nach dem Aktivieren kann dieser Plan nicht mehr bearbeitet werden. Möchten Sie
              fortfahren?
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setShowActivateDialog(false)}
                className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={confirmActivate}
                className="px-4 py-2 bg-[var(--brand-ink)] text-white rounded-md hover:bg-[var(--brand-slate)] transition-colors"
              >
                Aktivieren
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

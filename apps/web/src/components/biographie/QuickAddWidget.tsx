"use client";

import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { useState } from "react";

interface QuickAddWidgetProps {
  activeTab: string;
  onSave: (feld: string, inhalt: string) => void;
  onClose: () => void;
}

const TAB_FIELDS: Record<string, string> = {
  leben: "Lebensgeschichte",
  vorlieben: "Vorlieben",
  ressourcen: "Ressourcen",
  kontakte: "Kontakte",
};

export function QuickAddWidget({ activeTab, onSave, onClose }: QuickAddWidgetProps) {
  const [inhalt, setInhalt] = useState("");
  const [selectedTab, setSelectedTab] = useState(activeTab);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!inhalt.trim()) return;

    setSaving(true);
    try {
      await onSave(selectedTab, inhalt);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <BackdropOverlay onClick={onClose} />
      <div className="relative z-10 bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Schnelleintrag</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            aria-label="Schließen"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <div className="mb-4">
          <label
            htmlFor="quickadd-bereich"
            className="block text-sm font-medium text-gray-700 mb-2"
          >
            Bereich
          </label>
          <select
            id="quickadd-bereich"
            value={selectedTab}
            onChange={(e) => setSelectedTab(e.target.value)}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] text-sm"
          >
            {Object.entries(TAB_FIELDS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <label htmlFor="quickadd-inhalt" className="block text-sm font-medium text-gray-700 mb-2">
            Eintrag
          </label>
          <textarea
            id="quickadd-inhalt"
            value={inhalt}
            onChange={(e) => setInhalt(e.target.value)}
            className="w-full rounded-md border-gray-300 shadow-sm focus:border-[var(--brand-ink)] focus:ring-[var(--brand-ink)] text-sm"
            rows={4}
            placeholder="Schnelleintrag für den aktuellen Besuch..."
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !inhalt.trim()}
            className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? "Speichere..." : "Speichern"}
          </button>
        </div>
      </div>
    </div>
  );
}

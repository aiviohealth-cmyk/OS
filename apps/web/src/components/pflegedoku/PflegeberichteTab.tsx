"use client";

import { useState } from "react";

interface PflegeberichteTabProps {
  patientId: string;
}

export function PflegeberichteTab({ patientId }: PflegeberichteTabProps) {
  const [entry, setEntry] = useState("");
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSave = async () => {
    if (!entry.trim()) return;
    setSaving(true);
    // TODO: Implement actual save
    await new Promise((resolve) => setTimeout(resolve, 500));
    setSuccess(true);
    setEntry("");
    setTimeout(() => setSuccess(false), 3000);
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      {success && (
        <div className="p-3 bg-green-100 border border-green-400 text-green-800 rounded-lg text-sm">
          Bericht gespeichert
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Neuer Bericht</h3>
        <textarea
          value={entry}
          onChange={(e) => setEntry(e.target.value)}
          rows={4}
          placeholder="Bericht eingeben..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <div className="flex justify-end gap-2 mt-3">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !entry.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Speichern..." : "Speichern"}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Chronologie</h3>
        <p className="text-sm text-gray-500">Noch keine Berichte vorhanden</p>
      </div>
    </div>
  );
}

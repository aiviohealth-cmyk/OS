"use client";

import { useState, useEffect, useCallback } from "react";
import { docClient, DocEntry } from "@/lib/api/documentation";

interface PflegeberichteTabProps {
  patientId: string;
}

interface ChronicologyItem {
  id: string;
  content: Record<string, unknown>;
  createdAt: string;
  createdBy: string;
}

export function PflegeberichteTab({ patientId }: PflegeberichteTabProps) {
  const [entry, setEntry] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [chronology, setChronology] = useState<ChronicologyItem[]>([]);
  const [toastMsg, setToastMsg] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const loadChronology = useCallback(async () => {
    try {
      setLoading(true);
      const result = await docClient.listPatientDocuments(patientId, {
        docType: "CUSTOM",
      });
      const docs = result.data || [];
      const sorted = docs.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setChronology(sorted);
    } catch (error) {
      setToastMsg({ type: "error", msg: "Chronologie konnte nicht geladen werden" });
      setTimeout(() => setToastMsg(null), 3000);
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    loadChronology();
  }, [loadChronology]);

  const handleSave = async () => {
    if (!entry.trim()) return;
    setSaving(true);
    try {
      await docClient.createDocumentEntry(patientId, {
        docType: "CUSTOM",
        content: { text: entry },
      });
      setToastMsg({ type: "success", msg: "Bericht wurde gespeichert" });
      setTimeout(() => setToastMsg(null), 3000);
      setEntry("");
      await loadChronology();
    } catch (error) {
      setToastMsg({ type: "error", msg: "Bericht konnte nicht gespeichert werden" });
      setTimeout(() => setToastMsg(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {toastMsg && (
        <div
          className={
            toastMsg.type === "success"
              ? "p-3 bg-green-100 text-green-800 rounded-lg text-sm"
              : "p-3 bg-red-100 text-red-800 rounded-lg text-sm"
          }
        >
          {toastMsg.msg}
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
          disabled={saving}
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
        {loading ? (
          <p className="text-sm text-gray-500">Lade Chronologie...</p>
        ) : chronology.length === 0 ? (
          <p className="text-sm text-gray-500">Noch keine Berichte vorhanden</p>
        ) : (
          <ul className="space-y-3">
            {chronology.map((item) => (
              <li key={item.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-sm text-gray-900 whitespace-pre-wrap">
                  {((item.content as Record<string, unknown>)?.text as string) ??
                    JSON.stringify(item.content)}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  {new Date(item.createdAt).toLocaleString("de-DE")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

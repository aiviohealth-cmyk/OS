"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { ArrowLeft, Edit, Trash2 } from "@/components/icons/lucide-compat";
import { ConfirmModal } from "@/components/organisms/ConfirmModal";
import { type LogbookEntry, fahrtenbuchAPI } from "@/lib/api/fahrtenbuch";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function FahrtDetailPage() {
  const router = useRouter();
  const params = useParams();
  const [entry, setEntry] = useState<LogbookEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [formData, setFormData] = useState({
    endMileage: "",
    endLocation: "",
    purpose: "",
    notes: "",
  });

  useEffect(() => {
    if (params.id) {
      fetchEntry(params.id as string);
    }
  }, [params.id]);

  async function fetchEntry(id: string) {
    try {
      const data = await fahrtenbuchAPI.getLogbookEntry(id);
      setEntry(data);
      setFormData({
        endMileage: data.endMileage?.toString() || "",
        endLocation: data.endLocation || "",
        purpose: data.purpose || "",
        notes: data.notes || "",
      });
    } catch (error) {
      console.error("Failed to fetch entry:", error);
    } finally {
      setLoading(false);
    }
  }

  const handleSave = async () => {
    if (!entry) return;
    try {
      await fahrtenbuchAPI.updateLogbookEntry(entry.id, {
        endMileage: formData.endMileage ? Number.parseInt(formData.endMileage) : undefined,
        endLocation: formData.endLocation || undefined,
        purpose: formData.purpose || undefined,
        notes: formData.notes || null,
      });
      setEditing(false);
      fetchEntry(entry.id);
    } catch (error) {
      console.error("Failed to update entry:", error);
    }
  };

  const handleDelete = async () => {
    if (!entry) return;
    try {
      await fahrtenbuchAPI.deleteLogbookEntry(entry.id);
      router.push("/fahrtenbuch");
    } catch (error) {
      console.error("Failed to delete entry:", error);
    }
  };

  if (loading) {
    return <div className="p-4 text-center">Lade...</div>;
  }

  if (!entry) {
    return (
      <div className="p-4 text-center text-slate-600 dark:text-slate-400">Fahrt nicht gefunden</div>
    );
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-50">Fahrt Details</h1>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
          >
            <Edit className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="p-2 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 rounded"
          >
            <Trash2 className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Fahrzeug</p>
            <p className="font-medium">{entry.vehicleName}</p>
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">Fahrer</p>
            <p className="font-medium">{entry.userName}</p>
          </div>
        </div>

        {editing ? (
          <div className="space-y-3">
            <Input
              label="Zielort"
              value={formData.endLocation}
              onChange={(e) => setFormData({ ...formData, endLocation: e.target.value })}
            />
            <Input
              label="Kilometerstand (Ende)"
              type="number"
              value={formData.endMileage}
              onChange={(e) => setFormData({ ...formData, endMileage: e.target.value })}
            />
            <Input
              label="Reisezweck"
              value={formData.purpose}
              onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
            />
            <Input
              label="Notizen"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
            <div className="flex gap-3 pt-3">
              <Button variant="secondary" onClick={() => setEditing(false)} className="flex-1">
                Abbrechen
              </Button>
              <Button variant="primary" onClick={handleSave} className="flex-1">
                Speichern
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Startort</p>
                <p className="font-medium">{entry.startLocation || "-"}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Zielort</p>
                <p className="font-medium">{entry.endLocation || "-"}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">km Start</p>
                <p className="font-medium">{entry.startMileage ?? "-"}</p>
              </div>
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">km Ende</p>
                <p className="font-medium">{entry.endMileage ?? "-"}</p>
              </div>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Reisezweck</p>
              <p className="font-medium">{entry.purpose || "-"}</p>
            </div>

            {entry.notes && (
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">Notizen</p>
                <p className="font-medium">{entry.notes}</p>
              </div>
            )}
          </>
        )}
      </div>

      <ConfirmModal
        isOpen={showDeleteConfirm}
        onCancel={() => setShowDeleteConfirm(false)}
        onConfirm={() => {
          void handleDelete();
        }}
        title="Fahrt löschen"
        message="Möchten Sie diese Fahrt wirklich löschen?"
        confirmText="Löschen"
        cancelText="Abbrechen"
        variant="danger"
      />
    </div>
  );
}

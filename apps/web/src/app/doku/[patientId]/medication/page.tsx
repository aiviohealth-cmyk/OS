"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { docClient } from "@/lib/api/documentation";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { Input } from "@/components/atoms/Input";

export default function MedicationAdministrationForm() {
  const params = useParams();
  const router = useRouter();
  const patientId = params?.patientId as string;

  const [formData, setFormData] = useState({
    medicationName: "",
    dosage: "",
    route: "",
    patientResponse: "",
  });
  const [adminDate, setAdminDate] = useState<Date | null | undefined>(new Date());
  const [adminTime, setAdminTime] = useState(new Date().toTimeString().slice(0, 5));
  const timeOfAdministration = useMemo(() => {
    if (!adminDate) return "";
    const d = new Date(adminDate);
    const [h, m] = adminTime.split(":").map(Number);
    d.setHours(h || 0, m || 0, 0, 0);
    return d.toISOString().slice(0, 16);
  }, [adminDate, adminTime]);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      await docClient.createDocumentEntry(patientId, {
        docType: "MEDICATION",
        content: {
          medicationName: formData.medicationName,
          dosage: formData.dosage,
          route: formData.route,
          timeOfAdministration: timeOfAdministration || new Date().toISOString().slice(0, 16),
          patientResponse: formData.patientResponse,
          createdAt: new Date().toISOString(),
        },
      });

      // Redirect back to patient documentation
      router.push(`/doku/${patientId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Speichern");
      setIsSaving(false);
    }
  };

  const handleExportPdf = async () => {
    try {
      const token = localStorage.getItem("auth-token");
      const response = await fetch(`/api/v1/patients/${patientId}/export/pdf?modules=medication`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `medication-${patientId}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        throw new Error("PDF-Export fehlgeschlagen");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Export");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4">
          <div className="flex items-center justify-between py-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex items-center gap-2 text-gray-600 hover:text-gray-900 text-sm font-medium"
            >
              <span>←</span> Zurück
            </button>
            <h1 className="text-base font-semibold text-gray-900">Medikamentengabe</h1>
            <button
              type="button"
              onClick={() => handleExportPdf()}
              disabled={isSaving}
              className="text-sm font-medium text-[var(--brand-ink)] hover:text-[var(--brand-slate)] disabled:opacity-50"
            >
              PDF exportieren
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-gray-200 p-6 space-y-6"
        >
          <div>
            <label
              htmlFor="medicationName"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Medikament
            </label>
            <input
              type="text"
              id="medicationName"
              name="medicationName"
              value={formData.medicationName}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              placeholder="Name des Medikaments"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dosage" className="block text-sm font-medium text-gray-700 mb-2">
                Dosierung
              </label>
              <input
                type="text"
                id="dosage"
                name="dosage"
                value={formData.dosage}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                placeholder="z.B. 10mg"
              />
            </div>

            <div>
              <label htmlFor="route" className="block text-sm font-medium text-gray-700 mb-2">
                Applikationsweg
              </label>
              <select
                id="route"
                name="route"
                value={formData.route}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              >
                <option value="">Wählen Sie einen Weg</option>
                <option value="oral">oral</option>
                <option value="intravenös">intravenös</option>
                <option value="subkutan">subkutan</option>
                <option value="intramuskulär">intramuskulär</option>
                <option value="topisch">topisch</option>
                <option value="rektal">rektal</option>
                <option value="inhalativ">inhalativ</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <OraiDatePicker label="Datum der Gabe" value={adminDate} onChange={setAdminDate} />
          </div>
          <div>
            <Input
              label="Zeit der Gabe"
              type="time"
              value={adminTime}
              onChange={(e) => setAdminTime(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="patientResponse"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Patientenreaktion
            </label>
            <textarea
              id="patientResponse"
              name="patientResponse"
              value={formData.patientResponse}
              onChange={handleChange}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              placeholder="Beschreiben Sie die Reaktion des Patienten..."
            />
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.back()}
              disabled={isSaving}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:ring-offset-2 disabled:opacity-50"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={() => handleExportPdf()}
              disabled={isSaving}
              className="px-4 py-2 text-sm font-medium text-[var(--brand-ink)] border border-gray-300 rounded-lg hover:bg-[var(--brand-mist)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:ring-offset-2 disabled:opacity-50"
            >
              PDF exportieren
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] border border-transparent rounded-lg hover:bg-[var(--brand-slate)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:ring-offset-2 disabled:opacity-50"
            >
              {isSaving ? "Wird gespeichert..." : "Speichern"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

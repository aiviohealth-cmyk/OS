// @ts-nocheck
"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { docClient } from "@/lib/api/documentation";
import { apiClient } from "@/lib/api/client";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { Input } from "@/components/atoms/Input";

interface BtmMedication {
  id: string;
  name: string;
  concentration?: string;
}

export default function BtmAdministrationForm() {
  const params = useParams();
  const router = useRouter();
  const patientId = params?.patientId as string;

  const [formData, setFormData] = useState({
    medicationId: "",
    medicationName: "",
    concentration: "",
    dosage: "",
    route: "oral",
    pin: "",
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
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingData, setPendingData] = useState(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleMedicationChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = e.target.options[e.target.selectedIndex];
    const medicationName = selected?.getAttribute("data-medication-name") ?? "";
    const concentration = selected?.getAttribute("data-concentration") ?? "";

    setFormData((prev) => ({
      ...prev,
      medicationId: e.target.value,
      medicationName: medicationName,
      concentration: concentration,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowPinModal(true);
  };

  const handlePinSubmit = async () => {
    setIsSaving(true);
    setError(null);

    try {
      const token = localStorage.getItem("auth-token");
      const response = await apiClient.post(
        `/v1/clients/${patientId}/btm-administrations`,
        {
          medicationId: formData.medicationId,
          medicationName: formData.medicationName,
          concentration: formData.concentration,
          dosage: formData.dosage,
          route: formData.route,
          timeOfAdministration: timeOfAdministration || new Date().toISOString().slice(0, 16),
          pin: formData.pin,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || "Fehler beim Speichern der BTM-Gabe");
      }

      router.push(`/doku/${patientId}/btm/tagesnachweis`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Speichern");
      setIsSaving(false);
      setShowPinModal(false);
    }
  };

  const handleExportPdf = async () => {
    try {
      const token = localStorage.getItem("auth-token");
      const today = new Date().toISOString().slice(0, 10);
      const response = await fetch(
        `/api/v1/clients/${patientId}/btm-tagesnachweis.pdf?date=${today}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `btm-tagesnachweis-${patientId}-${today}.pdf`;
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
    <>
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
              <h1 className="text-base font-semibold text-gray-900">BTM-Gabe dokumentieren</h1>
              <button
                type="button"
                onClick={() => router.push(`/doku/${patientId}/btm/tagesnachweis`)}
                disabled={isSaving}
                className="text-sm font-medium text-[var(--brand-ink)] hover:text-[var(--brand-slate)] disabled:opacity-50"
              >
                Tagesnachweis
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
                htmlFor="medicationId"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                BTM-Medikament *
              </label>
              <select
                id="medicationId"
                name="medicationId"
                value={formData.medicationId}
                onChange={handleMedicationChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              >
                <option value="">Bitte wählen</option>
                <option
                  value="morphine"
                  data-medication-name="Morphin"
                  data-concentration="10mg/ml"
                >
                  Morphin
                </option>
                <option
                  value="fentanyl"
                  data-medication-name="Fentanyl"
                  data-concentration="0.05mg/ml"
                >
                  Fentanyl
                </option>
                <option
                  value="oxycodone"
                  data-medication-name="Oxycodon"
                  data-concentration="5mg/ml"
                >
                  Oxycodon
                </option>
                <option
                  value="hydromorphone"
                  data-medication-name="Hydromorphon"
                  data-concentration="8mg/ml"
                >
                  Hydromorphon
                </option>
                <option
                  value="buprenorphine"
                  data-medication-name="Buprenorphin"
                  data-concentration="0.2mg/ml"
                >
                  Buprenorphin
                </option>
                <option
                  value="methadone"
                  data-medication-name="Methadon"
                  data-concentration="10mg/ml"
                >
                  Methadon
                </option>
                <option value="codeine" data-medication-name="Codein" data-concentration="30mg/ml">
                  Codein
                </option>
                <option
                  value="tramadol"
                  data-medication-name="Tramadol"
                  data-concentration="50mg/ml"
                >
                  Tramadol
                </option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="concentration"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Konzentration
                </label>
                <input
                  type="text"
                  id="concentration"
                  name="concentration"
                  value={formData.concentration}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
                  placeholder="z.B. 10mg/ml"
                />
              </div>

              <div>
                <label htmlFor="dosage" className="block text-sm font-medium text-gray-700 mb-2">
                  Dosis *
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
            </div>

            <div>
              <label htmlFor="route" className="block text-sm font-medium text-gray-700 mb-2">
                Applikationsweg *
              </label>
              <select
                id="route"
                name="route"
                value={formData.route}
                onChange={handleChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent"
              >
                <option value="oral">oral</option>
                <option value="intravenös">intravenös</option>
                <option value="subkutan">subkutan</option>
                <option value="intramuskulär">intramuskulär</option>
                <option value="transdermal">transdermal</option>
                <option value="rektal">rektal</option>
              </select>
            </div>

            <div className="space-y-2">
              <OraiDatePicker label="Datum der Gabe *" value={adminDate} onChange={setAdminDate} />
            </div>
            <div>
              <Input
                label="Zeit der Gabe *"
                type="time"
                value={adminTime}
                onChange={(e) => setAdminTime(e.target.value)}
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
                onClick={handleExportPdf}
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

      {showPinModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Sicherheitsüberprüfung</h2>
            <p className="text-sm text-gray-600 mb-4">
              Bitte geben Sie Ihre PIN zur Bestätigung der BTM-Gabe ein (BtMVV §9).
            </p>
            <input
              type="password"
              value={formData.pin}
              onChange={(e) => setFormData((prev) => ({ ...prev, pin: e.target.value }))}
              placeholder="PIN eingeben"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent mb-4"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowPinModal(false)}
                className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handlePinSubmit}
                disabled={!formData.pin}
                className="flex-1 px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] border border-transparent rounded-lg hover:bg-[var(--brand-slate)] disabled:opacity-50"
              >
                Bestätigen
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

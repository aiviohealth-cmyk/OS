"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { OfflineIndicator } from "@/components/offline-indicator";
import {
  saveVitalSignOffline,
  getOfflineVitalsForPatient,
  type OfflineVitalSign,
} from "@/lib/offline/vitals-db";

interface VitalThreshold {
  min?: number;
  max?: number;
}

const THRESHOLDS: Record<string, VitalThreshold> = {
  systolicBp: { min: 90, max: 180 },
  diastolicBp: { min: 60, max: 110 },
  pulse: { min: 50, max: 100 },
  temperature: { min: 36.0, max: 37.5 },
  bloodGlucose: { min: 70, max: 180 },
  o2Saturation: { min: 94 },
  painNrs: { max: 4 },
};

const FIELD_LABELS: Record<string, string> = {
  systolicBp: "Systolisch (mmHg)",
  diastolicBp: "Diastolisch (mmHg)",
  pulse: "Puls (bpm)",
  temperature: "Temperatur (°C)",
  bloodGlucose: "Blutzucker (mg/dL)",
  o2Saturation: "O₂-Sättigung (%)",
  weight: "Gewicht (kg)",
  painNrs: "Schmerz NRS (0–10)",
};

type VitalFormData = {
  systolicBp: string;
  diastolicBp: string;
  pulse: string;
  temperature: string;
  bloodGlucose: string;
  o2Saturation: string;
  weight: string;
  painNrs: string;
  notes: string;
  recordedAt: string;
};

const CHART_FIELDS = [
  "systolicBp",
  "pulse",
  "o2Saturation",
  "temperature",
] as const;
const CHART_COLORS = {
  systolicBp: "#ef4444",
  pulse: "#3b82f6",
  o2Saturation: "#10b981",
  temperature: "#f59e0b",
};

function isOutOfRange(field: string, value: number): boolean {
  const t = THRESHOLDS[field];
  if (!t) return false;
  if (t.min !== undefined && value < t.min) return true;
  if (t.max !== undefined && value > t.max) return true;
  return false;
}

export default function VitalsPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params?.patientId as string;

  const [isOnline, setIsOnline] = useState(true);
  const [offlinePendingCount, setOfflinePendingCount] = useState(0);
  const [history, setHistory] = useState<OfflineVitalSign[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState<VitalFormData>({
    systolicBp: "",
    diastolicBp: "",
    pulse: "",
    temperature: "",
    bloodGlucose: "",
    o2Saturation: "",
    weight: "",
    painNrs: "",
    notes: "",
    recordedAt: new Date().toISOString().slice(0, 16),
  });

  const loadLocalHistory = useCallback(async () => {
    try {
      const local = await getOfflineVitalsForPatient(patientId);
      const sorted = local.sort(
        (a, b) =>
          new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime(),
      );
      setHistory(sorted);
      setOfflinePendingCount(
        local.filter((v) => v.status === "pending").length,
      );
    } catch {
      // IndexedDB not available (e.g. SSR guard)
    }
  }, [patientId]);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    loadLocalHistory();
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [loadLocalHistory]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);

    try {
      const entry: OfflineVitalSign = {
        clientId: crypto.randomUUID(),
        patientId,
        recordedAt: new Date(form.recordedAt).toISOString(),
        systolicBp: form.systolicBp ? Number(form.systolicBp) : undefined,
        diastolicBp: form.diastolicBp ? Number(form.diastolicBp) : undefined,
        pulse: form.pulse ? Number(form.pulse) : undefined,
        temperature: form.temperature ? Number(form.temperature) : undefined,
        bloodGlucose: form.bloodGlucose ? Number(form.bloodGlucose) : undefined,
        o2Saturation: form.o2Saturation ? Number(form.o2Saturation) : undefined,
        weight: form.weight ? Number(form.weight) : undefined,
        painNrs: form.painNrs ? Number(form.painNrs) : undefined,
        notes: form.notes || undefined,
        status: "pending",
        createdAt: new Date().toISOString(),
        retryCount: 0,
      };

      await saveVitalSignOffline(entry);

      if (isOnline) {
        // TODO: sync to API when backend endpoint available
        // await apiClient.post(`/v1/patients/${patientId}/vital-signs`, entry);
      }

      setSuccess(true);
      setShowForm(false);
      setForm({
        systolicBp: "",
        diastolicBp: "",
        pulse: "",
        temperature: "",
        bloodGlucose: "",
        o2Saturation: "",
        weight: "",
        painNrs: "",
        notes: "",
        recordedAt: new Date().toISOString().slice(0, 16),
      });
      await loadLocalHistory();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Speichern");
    } finally {
      setSaving(false);
    }
  };

  const chartData = [...history]
    .reverse()
    .slice(-20)
    .map((v) => ({
      time: new Date(v.recordedAt).toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "2-digit",
      }),
      systolicBp: v.systolicBp,
      pulse: v.pulse,
      o2Saturation: v.o2Saturation,
      temperature: v.temperature ? Number(v.temperature) : undefined,
    }));

  return (
    <div className="min-h-screen bg-gray-50">
      <OfflineIndicator isOnline={isOnline} />

      <header className="bg-white border-b border-gray-200 px-4 py-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="text-gray-600 hover:text-gray-900 p-1"
        >
          &#8592;
        </button>
        <h1 className="text-lg font-semibold text-gray-900 flex-1">
          Vitalzeichen
        </h1>
        {offlinePendingCount > 0 && (
          <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full font-medium">
            {offlinePendingCount} ausstehend
          </span>
        )}
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 active:bg-blue-800"
        >
          + Erfassen
        </button>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
        {success && (
          <div className="p-3 bg-green-100 border border-green-400 text-green-800 rounded-lg text-sm">
            Vitalzeichen gespeichert
            {!isOnline ? " (offline, wird synchronisiert)" : ""}
          </div>
        )}
        {error && (
          <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {showForm && (
          <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
            <h2 className="font-semibold text-gray-900 mb-4">
              Neue Messung erfassen
            </h2>

            <div className="mb-4">
              <label
                htmlFor="recorded-at"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Messzeitpunkt
              </label>
              <input
                id="recorded-at"
                type="datetime-local"
                value={form.recordedAt}
                onChange={(e) =>
                  setForm({ ...form, recordedAt: e.target.value })
                }
                className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              {(
                Object.keys(FIELD_LABELS) as Array<keyof typeof FIELD_LABELS>
              ).map((field) => (
                <div key={field}>
                  <label
                    htmlFor={`vital-${field}`}
                    className="block text-xs font-medium text-gray-700 mb-1"
                  >
                    {FIELD_LABELS[field]}
                  </label>
                  <input
                    id={`vital-${field}`}
                    type="number"
                    step={field === "temperature" ? "0.1" : "1"}
                    value={form[field as keyof VitalFormData]}
                    onChange={(e) =>
                      setForm({ ...form, [field]: e.target.value })
                    }
                    placeholder="—"
                    className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    inputMode="decimal"
                  />
                </div>
              ))}
            </div>

            <div className="mb-4">
              <label
                htmlFor="vitals-notes"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Notizen
              </label>
              <textarea
                id="vitals-notes"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                rows={2}
                className="w-full p-3 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="flex-1 py-3 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
              >
                Abbrechen
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex-1 py-3 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {saving
                  ? "Speichern..."
                  : isOnline
                    ? "Speichern"
                    : "Offline speichern"}
              </button>
            </div>
          </div>
        )}

        {chartData.length > 1 && (
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <h2 className="font-semibold text-gray-900 mb-4">Verlauf</h2>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  {CHART_FIELDS.map((field) => (
                    <Line
                      key={field}
                      type="monotone"
                      dataKey={field}
                      stroke={CHART_COLORS[field]}
                      dot={{ r: 3 }}
                      strokeWidth={2}
                      connectNulls
                    />
                  ))}
                  <ReferenceLine
                    y={90}
                    stroke="#ef4444"
                    strokeDasharray="4 4"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-3 mt-2">
              {CHART_FIELDS.map((field) => (
                <span
                  key={field}
                  className="flex items-center gap-1 text-xs text-gray-600"
                >
                  <span
                    className="inline-block w-3 h-3 rounded-full"
                    style={{ background: CHART_COLORS[field] }}
                  />
                  {FIELD_LABELS[field]?.split(" ")[0]}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          <h2 className="font-semibold text-gray-900">Messungen</h2>
          {history.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-500">
              <p className="text-4xl mb-3">📊</p>
              <p>Noch keine Messungen vorhanden.</p>
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="mt-3 text-blue-600 text-sm font-medium hover:underline"
              >
                Erste Messung erfassen
              </button>
            </div>
          ) : (
            history.map((entry) => {
              const alerts = (
                Object.entries({
                  systolicBp: entry.systolicBp,
                  diastolicBp: entry.diastolicBp,
                  pulse: entry.pulse,
                  temperature: entry.temperature
                    ? Number(entry.temperature)
                    : undefined,
                  bloodGlucose: entry.bloodGlucose
                    ? Number(entry.bloodGlucose)
                    : undefined,
                  o2Saturation: entry.o2Saturation,
                  painNrs: entry.painNrs,
                }) as [string, number | undefined][]
              ).filter(([f, v]) => v !== undefined && isOutOfRange(f, v));

              return (
                <div
                  key={entry.clientId}
                  className={`bg-white rounded-xl border p-4 ${alerts.length > 0 ? "border-red-200 bg-red-50" : "border-gray-200"}`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {new Date(entry.recordedAt).toLocaleString("de-DE")}
                      </p>
                      {entry.status === "pending" && (
                        <span className="text-xs text-yellow-600 font-medium">
                          Nicht synchronisiert
                        </span>
                      )}
                    </div>
                    {alerts.length > 0 && (
                      <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
                        ⚠ {alerts.length} Auffälligkeit
                        {alerts.length > 1 ? "en" : ""}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {entry.systolicBp && (
                      <Vital
                        label="RR sys"
                        value={`${entry.systolicBp}${entry.diastolicBp ? `/${entry.diastolicBp}` : ""}`}
                        unit="mmHg"
                        alert={isOutOfRange("systolicBp", entry.systolicBp)}
                      />
                    )}
                    {entry.pulse && (
                      <Vital
                        label="Puls"
                        value={String(entry.pulse)}
                        unit="bpm"
                        alert={isOutOfRange("pulse", entry.pulse)}
                      />
                    )}
                    {entry.temperature && (
                      <Vital
                        label="Temp"
                        value={String(entry.temperature)}
                        unit="°C"
                        alert={isOutOfRange(
                          "temperature",
                          Number(entry.temperature),
                        )}
                      />
                    )}
                    {entry.o2Saturation && (
                      <Vital
                        label="SpO₂"
                        value={String(entry.o2Saturation)}
                        unit="%"
                        alert={isOutOfRange("o2Saturation", entry.o2Saturation)}
                      />
                    )}
                    {entry.bloodGlucose && (
                      <Vital
                        label="BZ"
                        value={String(entry.bloodGlucose)}
                        unit="mg/dL"
                        alert={isOutOfRange(
                          "bloodGlucose",
                          Number(entry.bloodGlucose),
                        )}
                      />
                    )}
                    {entry.weight && (
                      <Vital
                        label="Gewicht"
                        value={String(entry.weight)}
                        unit="kg"
                        alert={false}
                      />
                    )}
                    {entry.painNrs !== undefined && (
                      <Vital
                        label="NRS"
                        value={String(entry.painNrs)}
                        unit="/10"
                        alert={isOutOfRange("painNrs", entry.painNrs)}
                      />
                    )}
                  </div>

                  {entry.notes && (
                    <p className="text-xs text-gray-500 mt-2 border-t border-gray-100 pt-2">
                      {entry.notes}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

function Vital({
  label,
  value,
  unit,
  alert,
}: {
  label: string;
  value: string;
  unit: string;
  alert: boolean;
}) {
  return (
    <div className={`rounded-lg p-2 ${alert ? "bg-red-100" : "bg-gray-50"}`}>
      <p className="text-xs text-gray-500">{label}</p>
      <p
        className={`text-base font-semibold ${alert ? "text-red-700" : "text-gray-900"}`}
      >
        {value}
        <span className="text-xs font-normal ml-1 text-gray-500">{unit}</span>
      </p>
    </div>
  );
}

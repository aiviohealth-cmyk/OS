"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { OfflineIndicator } from "@/components/offline-indicator";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { Input } from "@/components/atoms/Input";
import { Activity } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface VitalwerteTabProps {
  patientId: string;
}

type VitalData = {
  systolicBp: string;
  diastolicBp: string;
  pulse: string;
  temperature: string;
  weight: string;
  notes: string;
};

export function VitalwerteTab({ patientId }: VitalwerteTabProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [history, setHistory] = useState<any[]>([]);

  const [form, setForm] = useState<VitalData>({
    systolicBp: "",
    diastolicBp: "",
    pulse: "",
    temperature: "",
    weight: "",
    notes: "",
  });
  const [vitalDate, setVitalDate] = useState<Date | null | undefined>(new Date());
  const [vitalTime, setVitalTime] = useState(new Date().toTimeString().slice(0, 5));
  const recordedAt = useMemo(() => {
    if (!vitalDate) return "";
    const d = new Date(vitalDate);
    const [h, m] = vitalTime.split(":").map(Number);
    d.setHours(h || 0, m || 0, 0, 0);
    return d.toISOString().slice(0, 16);
  }, [vitalDate, vitalTime]);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    // TODO: Implement actual save
    await new Promise((resolve) => setTimeout(resolve, 500));
    setSuccess(true);
    setForm({
      systolicBp: "",
      diastolicBp: "",
      pulse: "",
      temperature: "",
      weight: "",
      notes: "",
    });
    setVitalDate(new Date());
    setVitalTime(new Date().toTimeString().slice(0, 5));
    setShowForm(false);
    setTimeout(() => setSuccess(false), 3000);
    setSaving(false);
  };

  const chartData = history.length > 0 ? history : [];

  return (
    <div className="space-y-4">
      <OfflineIndicator isOnline={isOnline} />

      {success && (
        <div className="p-3 bg-green-100 border border-green-400 text-green-800 rounded-lg text-sm">
          Vitalwerte gespeichert
        </div>
      )}

      {!showForm ? (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="w-full py-3 border-2 border-dashed border-gray-300 rounded-lg text-gray-500 text-sm hover:border-gray-400 hover:text-[var(--brand-ink)] transition-colors"
          >
            + Vitalwerte erfassen
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Vitalwerte erfassen</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="vw-systolic" className="block text-xs text-gray-500 mb-1">
                Systolisch (mmHg)
              </label>
              <input
                id="vw-systolic"
                type="number"
                value={form.systolicBp}
                onChange={(e) => setForm({ ...form, systolicBp: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--brand-ink)]"
              />
            </div>
            <div>
              <label htmlFor="vw-diastolic" className="block text-xs text-gray-500 mb-1">
                Diastolisch (mmHg)
              </label>
              <input
                id="vw-diastolic"
                type="number"
                value={form.diastolicBp}
                onChange={(e) => setForm({ ...form, diastolicBp: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--brand-ink)]"
              />
            </div>
            <div>
              <label htmlFor="vw-pulse" className="block text-xs text-gray-500 mb-1">
                Puls (bpm)
              </label>
              <input
                id="vw-pulse"
                type="number"
                value={form.pulse}
                onChange={(e) => setForm({ ...form, pulse: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--brand-ink)]"
              />
            </div>
            <div>
              <label htmlFor="vw-temp" className="block text-xs text-gray-500 mb-1">
                Temperatur (°C)
              </label>
              <input
                id="vw-temp"
                type="number"
                step="0.1"
                value={form.temperature}
                onChange={(e) => setForm({ ...form, temperature: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--brand-ink)]"
              />
            </div>
            <div>
              <label htmlFor="vw-weight" className="block text-xs text-gray-500 mb-1">
                Gewicht (kg)
              </label>
              <input
                id="vw-weight"
                type="number"
                step="0.1"
                value={form.weight}
                onChange={(e) => setForm({ ...form, weight: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-[var(--brand-ink)]"
              />
            </div>
            <div>
              <OraiDatePicker label="Datum" value={vitalDate} onChange={setVitalDate} />
            </div>
            <div>
              <Input
                label="Uhrzeit"
                type="time"
                value={vitalTime}
                onChange={(e) => setVitalTime(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-3">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-200"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 bg-[var(--brand-ink)] text-white rounded-lg text-sm font-semibold hover:bg-[var(--brand-slate)] disabled:opacity-50"
            >
              {saving ? "Speichern..." : "Speichern"}
            </button>
          </div>
        </div>
      )}

      {chartData.length > 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <h3 className="font-semibold text-gray-900 mb-3">Verlauf</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="recordedAt" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="systolicBp" stroke="#ef4444" />
              <Line type="monotone" dataKey="pulse" stroke="#3b82f6" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <EmptyState
          emptyStateType="empty-list"
          icon={Activity}
          title="Noch keine Vitalwerte erfasst"
          description="Trage deine erste Messung oben ein, um den Verlauf zu starten."
        />
      )}
    </div>
  );
}

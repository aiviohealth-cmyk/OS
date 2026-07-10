"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { ArrowLeft } from "@/components/icons/lucide-compat";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { fahrtenbuchAPI } from "@/lib/api/fahrtenbuch";
import { tourAPI } from "@/lib/api/tours";
import { getStoredUser } from "@/lib/auth";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";

function NewFahrtForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    vehicleId: searchParams.get("vehicleId") || "",
    startMileage: "",
    startLocation: "",
    endLocation: "",
    purpose: "",
    reason: "tour",
    notes: "",
  });
  const [startedAtDate, setStartedAtDate] = useState<Date | null | undefined>(new Date());
  const [startedAtTime, setStartedAtTime] = useState(new Date().toTimeString().slice(0, 5));
  const startedAt = useMemo(() => {
    if (!startedAtDate) return "";
    const d = new Date(startedAtDate);
    const [h, m] = startedAtTime.split(":").map(Number);
    d.setHours(h || 0, m || 0, 0, 0);
    return d.toISOString().slice(0, 16);
  }, [startedAtDate, startedAtTime]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const currentUser = getStoredUser();

  useEffect(() => {
    fetchVehicles();
  }, []);

  async function fetchVehicles() {
    try {
      const data = await tourAPI.getVehicles();
      setVehicles(data);
    } catch (error) {
      console.error("Failed to fetch vehicles:", error);
    }
  }

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.vehicleId) newErrors.vehicleId = "Fahrzeug erforderlich";
    if (!formData.startMileage) newErrors.startMileage = "Kilometerstand erforderlich";
    if (!formData.startLocation) newErrors.startLocation = "Startort erforderlich";
    if (!formData.endLocation) newErrors.endLocation = "Zielort erforderlich";
    if (!formData.purpose) newErrors.purpose = "Reisezweck erforderlich";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setSubmitError(null);
    try {
      await fahrtenbuchAPI.createLogbookEntry({
        vehicleId: formData.vehicleId,
        userId: currentUser?.id || "",
        reason: formData.reason as any,
        startedAt: new Date(startedAt).toISOString(),
        startMileage: Number.parseInt(formData.startMileage),
        startLocation: formData.startLocation,
        endLocation: formData.endLocation,
        purpose: formData.purpose,
        notes: formData.notes || undefined,
      });
      router.push("/fahrtenbuch");
    } catch (error) {
      console.error("Failed to create entry:", error);
      setSubmitError("Speichern fehlgeschlagen. Bitte versuche es erneut.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  return (
    <div className="p-4">
      <div className="flex items-center gap-2 mb-4">
        <button
          type="button"
          onClick={() => router.back()}
          className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">Neue Fahrt</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Select
          label="Fahrzeug"
          value={formData.vehicleId}
          onChange={(e) => handleChange("vehicleId", e.target.value)}
          error={errors.vehicleId}
        >
          <option value="">Bitte wählen</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name || v.id}
            </option>
          ))}
        </Select>

        <Input
          label="Kilometerstand (Start)"
          type="number"
          value={formData.startMileage}
          onChange={(e) => handleChange("startMileage", e.target.value)}
          error={errors.startMileage}
          placeholder="z.B. 12345"
        />

        <Input
          label="Startort"
          value={formData.startLocation}
          onChange={(e) => handleChange("startLocation", e.target.value)}
          error={errors.startLocation}
          placeholder="z.B. Büro"
        />

        <Input
          label="Zielort"
          value={formData.endLocation}
          onChange={(e) => handleChange("endLocation", e.target.value)}
          error={errors.endLocation}
          placeholder="z.B. Klient Müller"
        />

        <Input
          label="Reisezweck"
          value={formData.purpose}
          onChange={(e) => handleChange("purpose", e.target.value)}
          error={errors.purpose}
          placeholder="z.B. Hausbesuch"
        />

        <Select
          label="Grund"
          value={formData.reason}
          onChange={(e) => handleChange("reason", e.target.value)}
        >
          <option value="tour">Tour</option>
          <option value="maintenance">Wartung</option>
          <option value="private_use">Privat</option>
          <option value="other">Sonstiges</option>
        </Select>

        <OraiDatePicker label="Datum" value={startedAtDate} onChange={setStartedAtDate} />
        <Input
          label="Uhrzeit"
          type="time"
          value={startedAtTime}
          onChange={(e) => setStartedAtTime(e.target.value)}
        />

        <Input
          label="Notizen (optional)"
          value={formData.notes}
          onChange={(e) => handleChange("notes", e.target.value)}
          placeholder="Zusätzliche Informationen"
        />

        {submitError && <p className="text-red-500 text-sm mt-1">{submitError}</p>}

        <div className="flex gap-3 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.back()}
            className="flex-1"
          >
            Abbrechen
          </Button>
          <Button type="submit" variant="primary" isLoading={loading} className="flex-1">
            Speichern
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function NewFahrtPage() {
  return (
    <Suspense fallback={<div className="p-4 text-center">Lade...</div>}>
      <NewFahrtForm />
    </Suspense>
  );
}

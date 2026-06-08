"use client";

import { type Vehicle, tourAPI } from "@/lib/api/tours";
import { AivioDatePicker } from "@/components/ui/AivioDatePicker";
import type React from "react";
import { useEffect, useState } from "react";

interface NewTourDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (nurseName: string, startTime: string, vehicleId?: string) => Promise<void>;
}

export const NewTourDialog: React.FC<NewTourDialogProps> = ({ isOpen, onClose, onCreate }) => {
  const [nurseName, setNurseName] = useState("");
  const [startTime, setStartTime] = useState("08:00");
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [vehicleId, setVehicleId] = useState<string>("");
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoadingVehicles, setIsLoadingVehicles] = useState(false);
  const [previousVehicle, setPreviousVehicle] = useState<Vehicle | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDateChange = (date: Date | null | undefined) => {
    setSelectedDate(date || new Date());
  };

  useEffect(() => {
    if (isOpen) {
      loadVehicles();
    }
  }, [isOpen]);

  const loadVehicles = async () => {
    setIsLoadingVehicles(true);
    try {
      const result = await tourAPI.getVehicles({ status: "active" });
      setVehicles(result);
    } catch {
      setVehicles([]);
    } finally {
      setIsLoadingVehicles(false);
    }
  };

  const handleCopyFromPreviousDay = async () => {
    if (!nurseName.trim()) {
      setError("Bitte zuerst Mitarbeiter/in auswählen");
      return;
    }

    try {
      const dateStr: string = new Date(selectedDate || new Date()).toISOString().substring(0, 10);
      const previousVehicleData = await tourAPI.getPreviousVehicle(nurseName, dateStr);
      setPreviousVehicle(previousVehicleData);
      setVehicleId(previousVehicleData.id);
    } catch {
      setPreviousVehicle(null);
      setError("Kein Fahrzeug vom Vortag gefunden");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nurseName.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await onCreate(nurseName.trim(), startTime, vehicleId || undefined);
      setNurseName("");
      setStartTime("08:00");
      setVehicleId("");
      setPreviousVehicle(null);
      onClose();
    } catch {
      setError("Tour konnte nicht erstellt werden. Bitte erneut versuchen.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <dialog
      open
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 m-0 w-full h-full max-w-none max-h-none border-none bg-transparent"
      aria-labelledby="new-tour-title"
    >
      <div className="w-full max-w-md rounded-xl bg-white dark:bg-gray-900 shadow-xl">
        <div className="border-b border-gray-200 dark:border-gray-700 px-6 py-4">
          <h2 id="new-tour-title" className="text-lg font-semibold text-gray-900 dark:text-gray-50">
            Neue Tour anlegen
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="nurseName"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
            >
              Mitarbeiter/in
            </label>
            <input
              id="nurseName"
              type="text"
              required
              value={nurseName}
              onChange={(e) => setNurseName(e.target.value)}
              placeholder="z.B. Anna Schmidt"
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-50 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label
              htmlFor="selectedDate"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
            >
              Datum
            </label>
            <AivioDatePicker
              value={selectedDate}
              onChange={handleDateChange}
              placeholder="TT.MM.JJJJ"
            />
          </div>

          <div>
            <label
              htmlFor="startTime"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
            >
              Tourstart
            </label>
            <input
              id="startTime"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="vehicle"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                Fahrzeug
              </label>
              <button
                type="button"
                onClick={handleCopyFromPreviousDay}
                disabled={!nurseName.trim()}
                className="text-xs font-medium text-primary-600 hover:text-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Fahrzeug vom Vortag übernehmen
              </button>
            </div>
            <select
              id="vehicle"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">Kein Fahrzeug</option>
              {isLoadingVehicles && <option>Lade Fahrzeuge...</option>}
              {!isLoadingVehicles &&
                vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.name}
                    {vehicle.licensePlate ? ` (${vehicle.licensePlate})` : ""}
                  </option>
                ))}
            </select>
            {previousVehicle && (
              <p className="mt-1 text-xs text-green-600 dark:text-green-400">
                Fahrzeug vom Vortag übernommen: {previousVehicle.name}
              </p>
            )}
          </div>

          {error && (
            <p role="alert" className="text-sm text-error-600 dark:text-error-400">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-md border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              disabled={!nurseName.trim() || isSubmitting}
              className="flex-1 rounded-md bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? "Erstellen…" : "+ Tour"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
};

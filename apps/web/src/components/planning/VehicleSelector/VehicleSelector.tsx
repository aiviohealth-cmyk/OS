"use client";

import { useState } from "react";
import { apiClient } from "@/lib/api/client";
import { useQuery } from "@tanstack/react-query";

interface Vehicle {
  id: string;
  name: string;
  licensePlate: string | null;
  type: "pkw" | "transporter" | "fahrrad" | "e-bike" | "other";
  status: "active" | "inactive" | "in_maintenance";
  capacityPersons: number;
}

interface VehicleSelectorProps {
  tourId: string;
  initialVehicleId: string | null;
  onChange: (vehicleId: string | null) => void;
}

export function VehicleSelector({
  tourId,
  initialVehicleId,
  onChange,
}: VehicleSelectorProps) {
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(
    initialVehicleId,
  );
  const [isOpen, setIsOpen] = useState(false);

  const {
    data: vehicles,
    isLoading,
    error,
  } = useQuery<Vehicle[]>({
    queryKey: ["vehicles"],
    queryFn: async () => {
      try {
        const response = await apiClient.get<Vehicle[]>(
          "/v1/vehicles?status=active",
        );
        return response;
      } catch (err) {
        console.error("Failed to fetch vehicles:", err);
        return [];
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const handleSelect = async (vehicleId: string | null) => {
    try {
      // Update local state immediately for optimistic UI
      setSelectedVehicleId(vehicleId);
      onChange(vehicleId);

      // Send update to server
      await apiClient.patch(`/v1/tours/${tourId}`, { vehicleId });
      setIsOpen(false);
    } catch (err) {
      console.error("Failed to update vehicle assignment:", err);
      // Revert on error
      setSelectedVehicleId(initialVehicleId);
      onChange(initialVehicleId);
    }
  };

  const selectedVehicle = vehicles?.find((v) => v.id === selectedVehicleId);

  if (isLoading) return <div className="text-sm text-slate-500">Lädt...</div>;
  if (error) return <div className="text-sm text-error-500">Fehler</div>;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-50"
        aria-label={
          selectedVehicle
            ? `Fahrzeug: ${selectedVehicle.name}`
            : "Kein Fahrzeug ausgewählt"
        }
      >
        <span aria-hidden="true">🚗</span>
        {selectedVehicle ? selectedVehicle.name : "Fahrzeug wählen"}
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-1 z-50 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 py-1">
          <button
            type="button"
            onClick={() => handleSelect(null)}
            className={`w-full text-left px-3 py-2 text-sm ${!selectedVehicleId ? "bg-slate-100 dark:bg-slate-700" : "hover:bg-slate-50 dark:hover:bg-slate-700"}`}
          >
            Kein Fahrzeug
          </button>
          {vehicles?.map((vehicle) => (
            <button
              type="button"
              key={vehicle.id}
              onClick={() => handleSelect(vehicle.id)}
              className={`w-full text-left px-3 py-2 text-sm ${selectedVehicleId === vehicle.id ? "bg-slate-100 dark:bg-slate-700" : "hover:bg-slate-50 dark:hover:bg-slate-700"}`}
            >
              {vehicle.name}
              {vehicle.licensePlate && (
                <span className="block text-xs text-slate-500 dark:text-slate-400">
                  {vehicle.licensePlate}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

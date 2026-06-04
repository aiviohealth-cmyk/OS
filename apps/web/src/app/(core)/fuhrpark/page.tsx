"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { AivioDatePicker } from "@/components/ui/AivioDatePicker";
import {
  type Vehicle,
  type VehicleDriverAssignment,
  type VehicleLogbookEntry,
  type VehicleTourHistoryEntry,
  tourAPI,
} from "@/lib/api/tours";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface LogbookEntryForm {
  userId: string;
  reason: "tour" | "maintenance" | "private_use" | "other";
  startedAt: string;
  startMileage: string;
  notes: string;
}

interface DriverAssignmentForm {
  userId: string;
  validFrom: string;
  validTo: string;
  notes: string;
}

export default function FuhrparkPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [logbook, setLogbook] = useState<VehicleLogbookEntry[]>([]);
  const [drivers, setDrivers] = useState<VehicleDriverAssignment[]>([]);
  const [tourHistory, setTourHistory] = useState<VehicleTourHistoryEntry[]>([]);
  const vehicleListRef = useRef<HTMLDivElement>(null);
  const logbookListRef = useRef<HTMLDivElement>(null);
  const [scrollPosition, setScrollPosition] = useState(0);
  const [tourHistoryLoading, setTourHistoryLoading] = useState(false);
  const [users, setUsers] = useState<{ id: string; name: string }[]>([]);
  const [showLogbookModal, setShowLogbookModal] = useState(false);
  const [showDriverModal, setShowDriverModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [logbookForm, setLogbookForm] = useState<LogbookEntryForm>({
    userId: "",
    reason: "tour",
    startedAt: new Date().toISOString().slice(0, 16),
    startMileage: "",
    notes: "",
  });
  const [driverForm, setDriverForm] = useState<DriverAssignmentForm>({
    userId: "",
    validFrom: new Date().toISOString().split("T")[0]!,
    validTo: "",
    notes: "",
  });

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<Vehicle["status"] | "">("");
  const [capacityFilter, setCapacityFilter] = useState<"" | "≤4" | "5-8" | ">8">("");

  // Debounced search
  const [debouncedSearch, setDebouncedSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filtered vehicles
  const filteredVehicles = useMemo(() => {
    return vehicles.filter((vehicle) => {
      // Search filter (name + license plate)
      const searchLower = debouncedSearch.toLowerCase();
      const matchesSearch =
        !debouncedSearch ||
        vehicle.name.toLowerCase().includes(searchLower) ||
        (vehicle.licensePlate?.toLowerCase().includes(searchLower) ?? false);

      // Status filter
      const matchesStatus = !statusFilter || vehicle.status === statusFilter;

      // Capacity filter
      let matchesCapacity = true;
      if (capacityFilter === "≤4") {
        matchesCapacity = vehicle.capacityPersons <= 4;
      } else if (capacityFilter === "5-8") {
        matchesCapacity = vehicle.capacityPersons >= 5 && vehicle.capacityPersons <= 8;
      } else if (capacityFilter === ">8") {
        matchesCapacity = vehicle.capacityPersons > 8;
      }

      return matchesSearch && matchesStatus && matchesCapacity;
    });
  }, [vehicles, debouncedSearch, statusFilter, capacityFilter]);

  // Restore scroll position when selection changes or filters change
  useEffect(() => {
    if (vehicleListRef.current) {
      vehicleListRef.current.scrollTop = scrollPosition;
    }
  }, [scrollPosition]);

  useEffect(() => {
    loadVehicles();
    loadUsers();
  }, []);

  const loadVehicles = async () => {
    try {
      setLoading(true);
      const data = await tourAPI.getVehicles();
      setVehicles(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fehler beim Laden der Fahrzeuge");
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("auth-token") : null;
      const response = await fetch("/api/v1/staff", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (response.ok) {
        const result = await response.json();
        const staff = result.data || result;
        setUsers(
          Array.isArray(staff)
            ? staff.map((s: any) => ({
                id: s.id,
                name: `${s.firstName} ${s.lastName}`,
              }))
            : []
        );
      }
    } catch (err) {
      console.error("Failed to load users:", err);
    }
  };

  const handleSelectVehicle = async (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    try {
      const [logbookData, driverData, tourHistoryData] = await Promise.all([
        tourAPI.getVehicleLogbook(vehicle.id),
        tourAPI.getVehicleDrivers(vehicle.id),
        tourAPI.getVehicleTourHistory(vehicle.id).catch(() => []),
      ]);
      setLogbook(logbookData);
      setDrivers(driverData);
      setTourHistory(tourHistoryData);
    } catch (err) {
      console.error("Failed to load vehicle details:", err);
    }
  };

  const handleCreateLogbookEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;

    try {
      await tourAPI.createLogbookEntry(selectedVehicle.id, {
        userId: logbookForm.userId,
        reason: logbookForm.reason,
        status: "active",
        startedAt: new Date(logbookForm.startedAt).toISOString(),
        endedAt: null,
        startMileage: logbookForm.startMileage ? Number.parseFloat(logbookForm.startMileage) : null,
        endMileage: null,
        notes: logbookForm.notes || null,
      });
      setShowLogbookModal(false);
      setLogbookForm({
        userId: "",
        reason: "tour",
        startedAt: new Date().toISOString().slice(0, 16),
        startMileage: "",
        notes: "",
      });
      handleSelectVehicle(selectedVehicle);
    } catch (err) {
      console.error("Failed to create logbook entry:", err);
    }
  };

  const handleDeleteLogbookEntry = async (entryId: string) => {
    if (!selectedVehicle) return;
    if (!confirm("Eintrag wirklich löschen?")) return;

    try {
      await tourAPI.deleteLogbookEntry(selectedVehicle.id, entryId);
      handleSelectVehicle(selectedVehicle);
    } catch (err) {
      console.error("Failed to delete logbook entry:", err);
    }
  };

  const handleCreateDriverAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle) return;

    try {
      await tourAPI.createDriverAssignment(selectedVehicle.id, {
        userId: driverForm.userId,
        validFrom: new Date(driverForm.validFrom).toISOString(),
        validTo: driverForm.validTo ? new Date(driverForm.validTo).toISOString() : null,
        notes: driverForm.notes || null,
        status: "active",
      });
      setShowDriverModal(false);
      setDriverForm({
        userId: "",
        validFrom: new Date().toISOString().split("T")[0]!,
        validTo: "",
        notes: "",
      });
      handleSelectVehicle(selectedVehicle);
    } catch (err) {
      console.error("Failed to create driver assignment:", err);
    }
  };

  const handleDeleteDriverAssignment = async (assignmentId: string) => {
    if (!selectedVehicle) return;
    if (!confirm("Fahrer-Zuordnung wirklich löschen?")) return;

    try {
      await tourAPI.deleteDriverAssignment(selectedVehicle.id, assignmentId);
      handleSelectVehicle(selectedVehicle);
    } catch (err) {
      console.error("Failed to delete driver assignment:", err);
    }
  };

  const handleUpdateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVehicle) return;

    try {
      await tourAPI.updateVehicle(editingVehicle.id, editingVehicle);
      setEditingVehicle(null);
      loadVehicles();
      if (selectedVehicle?.id === editingVehicle.id) {
        handleSelectVehicle(editingVehicle);
      }
    } catch (err) {
      console.error("Failed to update vehicle:", err);
    }
  };

  const getVehicleTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      pkw: "PKW",
      e_pkw: "E-PKW",
      transporter: "Transporter",
      kleinbus: "Kleinbus",
      roller: "Roller",
      other: "Sonstige",
    };
    return labels[type] || type;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      active: "bg-green-100 text-green-800",
      inactive: "bg-gray-100 text-gray-800",
      in_maintenance: "bg-yellow-100 text-yellow-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Fuhrpark</h1>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <label
              htmlFor="vehicle-search"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Suche
            </label>
            <Input
              id="vehicle-search"
              type="text"
              placeholder="Name oder Kennzeichen..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
            />
          </div>

          {/* Status Filter */}
          <div className="sm:w-48">
            <label htmlFor="status-filter" className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as Vehicle["status"] | "")}
              className="w-full border border-gray-300 rounded px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
            >
              <option value="">Alle</option>
              <option value="active">Aktiv</option>
              <option value="inactive">Inaktiv</option>
              <option value="in_maintenance">Wartung</option>
            </select>
          </div>

          {/* Capacity Filter */}
          <div className="sm:w-48">
            <label
              htmlFor="capacity-filter"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Kapazität
            </label>
            <select
              id="capacity-filter"
              value={capacityFilter}
              onChange={(e) => setCapacityFilter(e.target.value as typeof capacityFilter)}
              className="w-full border border-gray-300 rounded px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
            >
              <option value="">Alle</option>
              <option value="≤4">≤4 Plätze</option>
              <option value="5-8">5–8 Plätze</option>
              <option value=">8">&gt;8 Plätze</option>
            </select>
          </div>
        </div>

        {/* Active filters indicator */}
        {(debouncedSearch || statusFilter || capacityFilter) && (
          <div className="flex items-center gap-2 mt-4 pt-4 border-t border-gray-200">
            <span className="text-sm text-gray-600">Aktive Filter:</span>
            {debouncedSearch && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-[var(--brand-slate)] text-xs rounded">
                Suche: "{debouncedSearch}"
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="ml-1 hover:text-[var(--brand-ink)]"
                >
                  ×
                </button>
              </span>
            )}
            {statusFilter && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                Status:{" "}
                {statusFilter === "active"
                  ? "Aktiv"
                  : statusFilter === "inactive"
                    ? "Inaktiv"
                    : "Wartung"}
                <button
                  type="button"
                  onClick={() => setStatusFilter("")}
                  className="ml-1 hover:text-green-600"
                >
                  ×
                </button>
              </span>
            )}
            {capacityFilter && (
              <span className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded">
                Kapazität:{" "}
                {capacityFilter === "≤4" ? "≤4" : capacityFilter === "5-8" ? "5–8" : ">8"}{" "}
                <button
                  type="button"
                  onClick={() => setCapacityFilter("")}
                  className="ml-1 hover:text-purple-600"
                >
                  ×
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("");
                setCapacityFilter("");
              }}
              className="text-sm text-gray-600 hover:text-gray-800 underline"
            >
              Alle zurücksetzen
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vehicle List */}
        <div className="bg-white rounded-lg shadow p-4">
          <h2 className="text-lg font-semibold mb-4">Fahrzeuge</h2>
          {loading ? (
            <div className="text-center py-8 text-gray-500">Lade Fahrzeuge...</div>
          ) : (
            <div
              ref={vehicleListRef}
              className="space-y-2"
              style={{ maxHeight: "400px", overflowY: "auto" }}
            >
              {filteredVehicles.map((vehicle) => (
                <button
                  key={vehicle.id}
                  type="button"
                  className={`w-full text-left p-3 border rounded-lg cursor-pointer transition ${
                    selectedVehicle?.id === vehicle.id
                      ? "border-[var(--brand-ink)] bg-[var(--brand-mist)]"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => {
                    setScrollPosition(vehicleListRef.current?.scrollTop || 0);
                    handleSelectVehicle(vehicle);
                  }}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-medium">{vehicle.name}</h3>
                      <p className="text-sm text-gray-600">
                        {vehicle.licensePlate} • {getVehicleTypeLabel(vehicle.type)}
                      </p>
                      {vehicle.capacityPersons && (
                        <p className="text-xs text-gray-500">
                          Kapazität: {vehicle.capacityPersons} Personen
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2 py-1 text-xs rounded-full ${getStatusColor(vehicle.status)}`}
                    >
                      {vehicle.status === "active"
                        ? "Aktiv"
                        : vehicle.status === "inactive"
                          ? "Inaktiv"
                          : "Wartung"}
                    </span>
                  </div>
                </button>
              ))}
              {filteredVehicles.length === 0 && (
                <p className="text-center text-gray-500 py-8">
                  {vehicles.length === 0
                    ? "Keine Fahrzeuge vorhanden"
                    : "Keine Fahrzeuge entsprechen den Filtern"}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Vehicle Details */}
        <div className="bg-white rounded-lg shadow p-6">
          {selectedVehicle ? (
            <div>
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-lg font-semibold mb-1">{selectedVehicle.name}</h2>
                  <p className="text-sm text-gray-600">
                    {selectedVehicle.licensePlate} • {getVehicleTypeLabel(selectedVehicle.type)}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setEditingVehicle(selectedVehicle)}
                >
                  Bearbeiten
                </Button>
              </div>

              {/* Current Driver */}
              <div className="mb-6">
                <h3 className="font-medium mb-2">Aktueller Fahrer</h3>
                {drivers.length > 0 ? (
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--brand-ink)]">
                      {users.find((u) => u.id === drivers[0]?.userId)?.name || drivers[0]?.userId}
                    </span>
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">Kein Fahrer zugewiesen</p>
                )}
              </div>

              {/* Logbook */}
              <div className="mb-6">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-medium">Fahrtenbuch</h3>
                  <Button size="sm" onClick={() => setShowLogbookModal(true)}>
                    + Eintrag
                  </Button>
                </div>

                {logbook.length > 0 ? (
                  <div
                    ref={logbookListRef}
                    className="space-y-2"
                    style={{ maxHeight: "400px", overflowY: "auto" }}
                  >
                    {logbook.map((entry) => (
                      <div
                        key={entry.id}
                        className="p-3 border rounded-lg flex justify-between items-start gap-2"
                      >
                        <div>
                          <p className="font-medium">
                            {new Date(entry.startedAt).toLocaleDateString()}
                          </p>
                          <p className="text-gray-600 text-xs">
                            Grund: {entry.reason} • Nutzer: {entry.userId}
                          </p>
                          {entry.notes && <p className="text-gray-500 text-xs">{entry.notes}</p>}
                        </div>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleDeleteLogbookEntry(entry.id)}
                        >
                          Löschen
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">Keine Einträge</p>
                )}
              </div>

              {/* Driver Assignments */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-medium whitespace-nowrap">Fahrer-Zuweisungen</h3>
                  <Button size="sm" onClick={() => setShowDriverModal(true)}>
                    Fahrer zuweisen
                  </Button>
                </div>
                {drivers.map((driver) => (
                  <div
                    key={driver.id}
                    className="p-2 border rounded text-sm flex justify-between items-center mb-2"
                  >
                    <div>
                      <p className="font-medium">
                        {users.find((u) => u.id === driver.userId)?.name || driver.userId}
                      </p>
                      <p className="text-gray-600 text-xs">
                        Gültig: {new Date(driver.validFrom).toLocaleDateString()} bis{" "}
                        {driver.validTo
                          ? new Date(driver.validTo).toLocaleDateString()
                          : "unbegrenzt"}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDeleteDriverAssignment(driver.id)}
                    >
                      Löschen
                    </Button>
                  </div>
                ))}
              </div>

              {/* Tour History */}
              <div className="mt-6">
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="font-medium">Tourhistorie</h3>
                  <span className="px-2 py-1 text-xs bg-gray-100 text-[var(--brand-slate)] rounded">
                    Aus Tourenplanung
                  </span>
                </div>
                <p className="text-xs text-gray-600 mb-3">
                  Automatisch übernommene Touren aus der Tourenplanung. Keine manuelle Bearbeitung
                  möglich.
                </p>
                {tourHistoryLoading ? (
                  <p className="text-gray-500 text-sm">Lade Tourhistorie...</p>
                ) : tourHistory.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b">
                          <th className="text-left py-2 px-2 font-medium text-gray-600">Datum</th>
                          <th className="text-left py-2 px-2 font-medium text-gray-600">Tour</th>
                          <th className="text-left py-2 px-2 font-medium text-gray-600">Fahrer</th>
                          <th className="text-right py-2 px-2 font-medium text-gray-600">km</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tourHistory.map((entry) => (
                          <tr key={entry.tourId} className="border-b last:border-0">
                            <td className="py-2 px-2">
                              {new Date(entry.date).toLocaleDateString("de-DE")}
                            </td>
                            <td className="py-2 px-2">{entry.tourName}</td>
                            <td className="py-2 px-2">{entry.driverName}</td>
                            <td className="py-2 px-2 text-right">
                              {entry.km.toLocaleString("de-DE")} km
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">Keine Touren in der Historie</p>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">Fahrzeug auswählen für Details</div>
          )}
        </div>
      </div>

      {/* Edit Vehicle Modal */}
      {editingVehicle && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-lg font-semibold mb-4">Fahrzeug bearbeiten</h2>
            <form onSubmit={handleUpdateVehicle} className="space-y-4">
              <div>
                <label htmlFor="edit-vehicle-name" className="block text-sm font-medium mb-1">
                  Name
                </label>
                <input
                  id="edit-vehicle-name"
                  type="text"
                  value={editingVehicle.name}
                  onChange={(e) =>
                    setEditingVehicle({
                      ...editingVehicle,
                      name: e.target.value,
                    })
                  }
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
              <div>
                <label htmlFor="edit-vehicle-plate" className="block text-sm font-medium mb-1">
                  Kennzeichen
                </label>
                <input
                  id="edit-vehicle-plate"
                  type="text"
                  value={editingVehicle.licensePlate || ""}
                  onChange={(e) =>
                    setEditingVehicle({
                      ...editingVehicle,
                      licensePlate: e.target.value,
                    })
                  }
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label htmlFor="edit-vehicle-type" className="block text-sm font-medium mb-1">
                  Typ
                </label>
                <select
                  id="edit-vehicle-type"
                  value={editingVehicle.type}
                  onChange={(e) =>
                    setEditingVehicle({
                      ...editingVehicle,
                      type: e.target.value as Vehicle["type"],
                    })
                  }
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="pkw">PKW</option>
                  <option value="e_pkw">E-PKW</option>
                  <option value="transporter">Transporter</option>
                  <option value="kleinbus">Kleinbus</option>
                  <option value="roller">Roller</option>
                  <option value="other">Sonstige</option>
                </select>
              </div>
              <div>
                <label htmlFor="edit-vehicle-status" className="block text-sm font-medium mb-1">
                  Status
                </label>
                <select
                  id="edit-vehicle-status"
                  value={editingVehicle.status}
                  onChange={(e) =>
                    setEditingVehicle({
                      ...editingVehicle,
                      status: e.target.value as Vehicle["status"],
                    })
                  }
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="active">Aktiv</option>
                  <option value="inactive">Inaktiv</option>
                  <option value="in_maintenance">Wartung</option>
                </select>
              </div>
              <div className="flex gap-2 justify-end mt-4">
                <Button variant="secondary" onClick={() => setEditingVehicle(null)}>
                  Abbrechen
                </Button>
                <Button type="submit" variant="primary">
                  Speichern
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Logbook Entry Modal */}
      {showLogbookModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-lg font-semibold mb-4">Fahrtenbuch-Eintrag</h2>
            <form onSubmit={handleCreateLogbookEntry} className="space-y-4">
              <div>
                <label htmlFor="logbook-user" className="block text-sm font-medium mb-1">
                  Nutzer
                </label>
                <select
                  id="logbook-user"
                  value={logbookForm.userId}
                  onChange={(e) => setLogbookForm({ ...logbookForm, userId: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                  required
                >
                  <option value="">Auswählen</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="logbook-reason" className="block text-sm font-medium mb-1">
                  Grund
                </label>
                <select
                  id="logbook-reason"
                  value={logbookForm.reason}
                  onChange={(e) =>
                    setLogbookForm({
                      ...logbookForm,
                      reason: e.target.value as LogbookEntryForm["reason"],
                    })
                  }
                  className="w-full border rounded px-3 py-2"
                >
                  <option value="tour">Tour</option>
                  <option value="maintenance">Wartung</option>
                  <option value="private_use">Privatnutzung</option>
                  <option value="other">Sonstige</option>
                </select>
              </div>
              <div>
                <label htmlFor="logbook-startedAt" className="block text-sm font-medium mb-1">
                  Startzeit
                </label>
                <input
                  id="logbook-startedAt"
                  type="datetime-local"
                  value={logbookForm.startedAt}
                  onChange={(e) =>
                    setLogbookForm({
                      ...logbookForm,
                      startedAt: e.target.value,
                    })
                  }
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
              <div>
                <label htmlFor="logbook-mileage" className="block text-sm font-medium mb-1">
                  Kilometerstand
                </label>
                <input
                  id="logbook-mileage"
                  type="number"
                  value={logbookForm.startMileage}
                  onChange={(e) =>
                    setLogbookForm({
                      ...logbookForm,
                      startMileage: e.target.value,
                    })
                  }
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label htmlFor="logbook-notes" className="block text-sm font-medium mb-1">
                  Notiz
                </label>
                <input
                  id="logbook-notes"
                  type="text"
                  value={logbookForm.notes}
                  onChange={(e) => setLogbookForm({ ...logbookForm, notes: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div className="flex gap-2 justify-end mt-4">
                <Button variant="secondary" onClick={() => setShowLogbookModal(false)}>
                  Abbrechen
                </Button>
                <Button type="submit" variant="primary">
                  Speichern
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Driver Assignment Modal */}
      {showDriverModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-lg font-semibold mb-4">Fahrer zuweisen</h2>
            <form onSubmit={handleCreateDriverAssignment} className="space-y-4">
              <div>
                <label htmlFor="driver-user" className="block text-sm font-medium mb-1">
                  Nutzer
                </label>
                <select
                  id="driver-user"
                  value={driverForm.userId}
                  onChange={(e) => setDriverForm({ ...driverForm, userId: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                  required
                >
                  <option value="">Auswählen</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <AivioDatePicker
                  label="Gültig ab"
                  value={driverForm.validFrom ? new Date(driverForm.validFrom) : null}
                  onChange={(date) =>
                    setDriverForm({
                      ...driverForm,
                      validFrom: date ? date.toISOString().split("T")[0] || "" : "",
                    })
                  }
                />
              </div>
              <div>
                <AivioDatePicker
                  label="Gültig bis (optional)"
                  value={driverForm.validTo ? new Date(driverForm.validTo) : null}
                  onChange={(date) =>
                    setDriverForm({
                      ...driverForm,
                      validTo: date ? date.toISOString().split("T")[0] || "" : "",
                    })
                  }
                />
              </div>
              <div>
                <label htmlFor="driver-notes" className="block text-sm font-medium mb-1">
                  Notiz
                </label>
                <input
                  id="driver-notes"
                  type="text"
                  value={driverForm.notes}
                  onChange={(e) => setDriverForm({ ...driverForm, notes: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div className="flex gap-2 justify-end mt-4">
                <Button variant="secondary" onClick={() => setShowDriverModal(false)}>
                  Abbrechen
                </Button>
                <Button type="submit" variant="primary">
                  Speichern
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

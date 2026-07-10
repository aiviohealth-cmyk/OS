"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Select } from "@/components/atoms/Select";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { DisclaimerBanner } from "@/components/fahrtenbuch/DisclaimerBanner";
import { DisclaimerModal } from "@/components/fahrtenbuch/DisclaimerModal";
import { LogbookEntryCard } from "@/components/fahrtenbuch/LogbookEntryCard";
import { Download, Filter, Plus } from "@/components/icons/lucide-compat";
import { type LogbookEntry as LogbookEntryType, fahrtenbuchAPI } from "@/lib/api/fahrtenbuch";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function FahrtenbuchPage() {
  const router = useRouter();
  const [entries, setEntries] = useState<LogbookEntryType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    vehicleId: "",
    status: "",
  });
  const [startDateTime, setStartDateTime] = useState<Date | null>(null);
  const [endDateTime, setEndDateTime] = useState<Date | null>(null);

  useEffect(() => {
    fetchEntries();
  }, []);

  async function fetchEntries() {
    setLoading(true);
    try {
      const data = await fahrtenbuchAPI.getLogbook(filters);
      setEntries(data);
    } catch (error) {
      console.error("Failed to fetch logbook:", error);
    } finally {
      setLoading(false);
    }
  }

  const handleFilterChange = (field: string, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const clearFilters = () => {
    setFilters({ startDate: "", endDate: "", vehicleId: "", status: "" });
  };

  const hasActiveFilters = Object.values(filters).some((v) => v !== "");

  return (
    <div className="p-4">
      <DisclaimerModal onDismiss={() => {}} />

      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">Fahrtenbuch</h1>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => router.push("/fahrtenbuch/export")}
            className="p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
            aria-label="Export"
          >
            <Download className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2 rounded ${showFilters ? "bg-gray-200 dark:bg-gray-700" : "hover:bg-gray-100 dark:hover:bg-gray-800"} text-gray-600 dark:text-gray-400`}
            aria-label="Filter"
          >
            <Filter className="h-5 w-5" />
          </button>
          <Button onClick={() => router.push("/fahrtenbuch/new")} size="sm">
            <Plus className="h-4 w-4 mr-1" />
            Neue Fahrt
          </Button>
        </div>
      </div>

      <DisclaimerBanner />

      {showFilters && (
        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 mb-4">
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-semibold text-gray-900 dark:text-gray-50">Filter</h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm text-primary-500 hover:text-primary-600"
              >
                Zurücksetzen
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <OraiDatePicker
              label="Von"
              value={startDateTime}
              onChange={(date) => {
                if (date) {
                  setFilters((prev) => ({ ...prev, startDate: date.toISOString() }));
                }
              }}
            />
            <OraiDatePicker
              label="Bis"
              value={endDateTime}
              onChange={(date) => {
                if (date) {
                  setFilters((prev) => ({ ...prev, endDate: date.toISOString() }));
                }
              }}
            />
            <Input
              label="Fahrzeug-ID"
              value={filters.vehicleId}
              onChange={(e) => handleFilterChange("vehicleId", e.target.value)}
              placeholder="z.B. F-001"
            />
            <Select
              label="Status"
              value={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
            >
              <option value="">Alle</option>
              <option value="active">Aktiv</option>
              <option value="completed">Abgeschlossen</option>
              <option value="cancelled">Storniert</option>
            </Select>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-8 text-gray-600 dark:text-gray-400">Lade Fahrten...</div>
      ) : (
        <div className="space-y-3">
          {entries.map((entry) => (
            <LogbookEntryCard key={entry.id} entry={entry} />
          ))}
          {entries.length === 0 && (
            <div className="text-center py-8 text-gray-600 dark:text-gray-400">
              Keine Fahrten vorhanden
            </div>
          )}
        </div>
      )}
    </div>
  );
}

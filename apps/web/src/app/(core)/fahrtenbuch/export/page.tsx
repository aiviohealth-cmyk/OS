"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { ExportGate } from "@/components/fahrtenbuch/ExportGate";
import { ArrowLeft, Download, FileSpreadsheet, FileText } from "@/components/icons/lucide-compat";
import { AivioDatePicker } from "@/components/ui/AivioDatePicker";
import { fahrtenbuchAPI } from "@/lib/api/fahrtenbuch";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ExportPage() {
  const router = useRouter();
  const [showGate, setShowGate] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    vehicleId: "",
  });

  const handleExport = async (format: "csv" | "pdf") => {
    setExporting(true);
    try {
      const data = await fahrtenbuchAPI.getLogbook(filters);

      if (format === "csv") {
        const headers = [
          "Datum",
          "Fahrer",
          "Fahrzeug",
          "Start",
          "Ziel",
          "km Start",
          "km Ende",
          "Grund",
          "Status",
        ];
        const rows = data.map((e) => [
          new Date(e.startedAt).toLocaleDateString("de-DE"),
          e.userName,
          e.vehicleName,
          e.startLocation || "-",
          e.endLocation || "-",
          e.startMileage?.toString() || "-",
          e.endMileage?.toString() || "-",
          e.reason,
          e.status,
        ]);

        const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `fahrtenbuch-export-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
      } else {
        alert("PDF-Export wird noch nicht unterstützt. Bitte verwenden Sie CSV.");
      }
    } catch (error) {
      console.error("Export failed:", error);
    } finally {
      setExporting(false);
      setShowGate(false);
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
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50">Export</h1>
      </div>

      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 mb-6">
        <h2 className="font-semibold text-gray-900 dark:text-gray-50 mb-4">Filter für Export</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AivioDatePicker
            label="Von"
            value={filters.startDate ? new Date(filters.startDate) : null}
            onChange={(date) =>
              setFilters({
                ...filters,
                startDate: date ? date.toISOString().split("T")[0] || "" : "",
              })
            }
          />
          <AivioDatePicker
            label="Bis"
            value={filters.endDate ? new Date(filters.endDate) : null}
            onChange={(date) =>
              setFilters({
                ...filters,
                endDate: date ? date.toISOString().split("T")[0] || "" : "",
              })
            }
          />
          <Input
            label="Fahrzeug-ID (optional)"
            value={filters.vehicleId}
            onChange={(e) => setFilters({ ...filters, vehicleId: e.target.value })}
            placeholder="Leer für alle"
          />
        </div>
      </div>

      {showGate ? (
        <ExportGate onConfirm={() => handleExport("csv")} onCancel={() => setShowGate(false)} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Button
            variant="primary"
            onClick={() => setShowGate(true)}
            disabled={exporting}
            className="h-16"
          >
            <FileSpreadsheet className="h-6 w-6 mr-2" />
            <div className="text-left">
              <div className="font-semibold">CSV Export</div>
              <div className="text-xs opacity-80">Excel-kompatibel</div>
            </div>
          </Button>
          <Button
            variant="secondary"
            disabled={true}
            className="h-16 opacity-50 cursor-not-allowed"
          >
            <FileText className="h-6 w-6 mr-2" />
            <div className="text-left">
              <div className="font-semibold">PDF Export</div>
              <div className="text-xs opacity-80">Demnächst</div>
            </div>
          </Button>
        </div>
      )}
    </div>
  );
}

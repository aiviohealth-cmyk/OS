// @ts-nocheck
import React, { useState } from "react";
import { billingClient } from "@/lib/api/billing";
import { useMutation, useQuery } from "@tanstack/react-query";

interface DTAExportWorkflowProps {
  billingPeriodId: string;
  year: number;
  month: number;
  onComplete?: () => void;
  onCancel?: () => void;
}

export function DTAExportWorkflow({
  billingPeriodId,
  year,
  month,
  onComplete,
  onCancel,
}: DTAExportWorkflowProps) {
  const [activeKostentraegerId, setActiveKostentraegerId] = useState<
    string | null
  >(null);
  const [validationStatus, setValidationStatus] = useState<
    Record<string, "pending" | "validated" | "exported" | "downloading">
  >({});

  // Mock kostentraeger list (should come from API)
  const kostentraeger = [
    { ik: "680111111", name: "AOK Nordwest" },
    { ik: "680222222", name: "DAK-Gesundheit" },
    { ik: "680333333", name: "Techniker Krankenkasse" },
    { ik: "680444444", name: "BKK" },
  ];

  // Validate claim mutation
  const validateMutation = useMutation({
    mutationFn: async (kostentraegerId: string) => {
      setValidationStatus((prev) => ({
        ...prev,
        [kostentraegerId]: "pending",
      }));
      // In real implementation, this would find the claim for this kostentraeger
      // For now, simulate validation
      return new Promise((resolve) => {
        setTimeout(resolve, 1000);
      });
    },
    onSuccess: (_, kostentraegerId) => {
      setValidationStatus((prev) => ({
        ...prev,
        [kostentraegerId]: "validated",
      }));
    },
  });

  // Export DTA mutation
  const exportMutation = useMutation({
    mutationFn: async (kostentraegerId: string) => {
      setValidationStatus((prev) => ({
        ...prev,
        [kostentraegerId]: "downloading",
      }));
      // Simulate DTA generation and download
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve({
            fileName: `DTA_${kostentraegerId}_${year}${String(month).padStart(2, "0")}.txt`,
          });
        }, 2000);
      });
    },
    onSuccess: (data, kostentraegerId) => {
      setValidationStatus((prev) => ({
        ...prev,
        [kostentraegerId]: "exported",
      }));
      // Trigger actual download
      const filename = (data as any).fileName;
      console.log("Download:", filename);
    },
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "validated":
        return "✓";
      case "exported":
        return "✅";
      case "downloading":
        return "⏳";
      case "pending":
        return "⌛";
      default:
        return "-";
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      validated: "Validiert",
      exported: "Exportiert",
      downloading: "Download läuft...",
      pending: "Wird validiert...",
    };
    return labels[status] || "Ausstehend";
  };

  const allExported = kostentraeger.every(
    (kt) => validationStatus[kt.ik] === "exported",
  );

  const periodLabel = `${year}-${String(month).padStart(2, "0")}`;

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-bold">DTA Export</h2>
          <button
            type="button"
            onClick={onCancel}
            className="text-gray-500 hover:text-gray-700 text-xl"
          >
            ✕
          </button>
        </div>
        <p className="text-sm text-gray-600">
          Periode: <span className="font-medium">{periodLabel}</span>
        </p>
      </div>

      {/* Kostentraeger List */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="space-y-3">
          {kostentraeger.map((kt) => {
            const status = validationStatus[kt.ik] || "pending";
            const isProcessing =
              validateMutation.isPending || exportMutation.isPending;

            return (
              <div
                key={kt.ik}
                onClick={() => setActiveKostentraegerId(kt.ik)}
                onKeyDown={(e) =>
                  e.key === "Enter" && setActiveKostentraegerId(kt.ik)
                }
                className={`p-3 border rounded-lg cursor-pointer transition ${
                  activeKostentraegerId === kt.ik
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="font-medium text-gray-900">{kt.name}</div>
                    <div className="text-xs text-gray-600">IK: {kt.ik}</div>
                  </div>
                  <span className="text-lg font-bold">
                    {getStatusIcon(status)}
                  </span>
                </div>

                <div className="flex gap-2">
                  {status === "pending" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        validateMutation.mutate(kt.ik);
                      }}
                      disabled={isProcessing}
                      className="flex-1 px-3 py-2 bg-blue-500 text-white text-sm font-medium rounded hover:bg-blue-600 disabled:opacity-50"
                    >
                      Validieren
                    </button>
                  )}

                  {status === "validated" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        exportMutation.mutate(kt.ik);
                      }}
                      disabled={isProcessing}
                      className="flex-1 px-3 py-2 bg-green-500 text-white text-sm font-medium rounded hover:bg-green-600 disabled:opacity-50"
                    >
                      Exportieren
                    </button>
                  )}

                  {status === "exported" && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        console.log("Download file for", kt.ik);
                      }}
                      className="flex-1 px-3 py-2 bg-gray-500 text-white text-sm font-medium rounded hover:bg-gray-600"
                    >
                      ↓ Herunterladen
                    </button>
                  )}

                  {status === "downloading" && (
                    <div className="flex-1 text-center text-sm text-gray-600 py-2">
                      Wird generiert...
                    </div>
                  )}

                  <div className="px-3 py-2 text-sm text-gray-600 bg-gray-50 rounded">
                    {getStatusLabel(status)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Submission Timeline */}
        {allExported && (
          <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
            <div className="font-medium text-green-900 mb-3">
              ✓ Alle DTA-Dateien erstellt
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-green-600">✅</span>
                <span>
                  {new Date().toLocaleDateString("de-DE")} — Exportiert
                </span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <span>📤</span>
                <span>Versand an Kassen möglich</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-gray-200 flex gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 font-medium rounded hover:bg-gray-300"
        >
          Abbrechen
        </button>
        <button
          type="button"
          onClick={onComplete}
          disabled={!allExported}
          className="flex-1 px-4 py-2 bg-blue-500 text-white font-medium rounded hover:bg-blue-600 disabled:opacity-50"
        >
          {allExported ? "Abrechnung abschließen" : "Alle exportieren"}
        </button>
      </div>
    </div>
  );
}

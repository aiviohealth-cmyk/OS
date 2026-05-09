// @ts-nocheck
import React, { useState, useEffect } from "react";
import { billingClient, type ServiceRecord } from "@/lib/api/billing";
import { useQuery, useMutation } from "@tanstack/react-query";

interface ServiceRecordingScreenProps {
  patientId: string;
  staffId: string;
  onSuccess?: (record: ServiceRecord) => void;
  onCancel?: () => void;
}

export function ServiceRecordingScreen({
  patientId,
  staffId,
  onSuccess,
  onCancel,
}: ServiceRecordingScreenProps) {
  const [selectedLK, setSelectedLK] = useState<string | null>(null);
  const [performedAt, setPerformedAt] = useState<string>(new Date().toISOString().split("T")[0]);
  const [quantity, setQuantity] = useState(1);
  const [isConfirming, setIsConfirming] = useState(false);
  const [recordId, setRecordId] = useState<string | null>(null);

  // Fetch frequently-used LKs for quick selection
  const { data: commonLKs } = useQuery({
    queryKey: ["common-lks"],
    queryFn: async () => {
      // Mock: In production, fetch from API
      // GET /v1/billing/leistungskomplexe?frequent=true
      return [
<<<<<<< HEAD
        { id: "lk01", lkNumber: "LK01", bezeichnung: "Kleine Morgen-/Abendtoilette" },
        { id: "lk03", lkNumber: "LK03", bezeichnung: "Große Morgen-/Abendtoilette" },
        { id: "lk05", lkNumber: "LK05", bezeichnung: "Behandlungspflege" },
        { id: "lk10", lkNumber: "LK10", bezeichnung: "Hausbesuch-Zuschlag" },
        { id: "lk21", lkNumber: "LK21", bezeichnung: "Hauswirtschaftliche Versorgung" },
=======
        {
          id: "lk01",
          lkNumber: "LK01",
          bezeichnung: "Kleine Morgen-/Abendtoilette",
        },
        {
          id: "lk03",
          lkNumber: "LK03",
          bezeichnung: "Große Morgen-/Abendtoilette",
        },
        { id: "lk05", lkNumber: "LK05", bezeichnung: "Behandlungspflege" },
        { id: "lk10", lkNumber: "LK10", bezeichnung: "Hausbesuch-Zuschlag" },
        {
          id: "lk21",
          lkNumber: "LK21",
          bezeichnung: "Hauswirtschaftliche Versorgung",
        },
>>>>>>> develop
      ];
    },
  });

  // Create service record
  const createMutation = useMutation({
    mutationFn: async () => {
      if (!selectedLK) throw new Error("LK not selected");
      const record = await billingClient.createServiceRecord({
        patientId,
        staffId,
        lkId: selectedLK,
        performedAt: `${performedAt}T${new Date().toTimeString().split(" ")[0]}`,
        quantity,
      });
      return record.data;
    },
    onSuccess: (data) => {
      setRecordId(data.id);
      setIsConfirming(true);
    },
  });

  // Confirm service record (staff signature)
  const confirmMutation = useMutation({
    mutationFn: async () => {
      if (!recordId) throw new Error("Record not created");
      const confirmed = await billingClient.confirmServiceRecord(recordId);
      return confirmed.data;
    },
    onSuccess: (data) => {
      onSuccess?.(data);
      // Reset form
      setSelectedLK(null);
      setQuantity(1);
      setIsConfirming(false);
      setRecordId(null);
    },
  });

  const handleCreate = async () => {
    await createMutation.mutateAsync();
  };

  const handleConfirm = async () => {
    await confirmMutation.mutateAsync();
  };

  const handleCancel = () => {
    setSelectedLK(null);
    setQuantity(1);
    setIsConfirming(false);
    setRecordId(null);
    onCancel?.();
  };

  // Confirmation screen
  if (isConfirming && recordId) {
    return (
      <div className="flex flex-col h-full gap-4 p-4 bg-white">
        <h2 className="text-lg font-bold">Leistung bestätigen</h2>

        <div className="flex-1 space-y-3">
          <div className="p-3 bg-blue-50 rounded border border-blue-200">
            <p className="text-sm text-gray-700">Bitte mit Fingerabdruck oder Face ID bestätigen</p>
          </div>

          <div className="bg-gray-50 p-3 rounded space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">LK:</span>
              <span className="font-medium">
                {commonLKs?.find((lk) => lk.id === selectedLK)?.lkNumber}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Datum:</span>
              <span className="font-medium">{performedAt}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Menge:</span>
              <span className="font-medium">{quantity}x</span>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCancel}
            disabled={confirmMutation.isPending}
            className="flex-1 px-4 py-3 bg-gray-200 text-gray-800 font-medium rounded-lg hover:bg-gray-300 disabled:opacity-50"
          >
            Abbrechen
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={confirmMutation.isPending}
            className="flex-1 px-4 py-3 bg-green-500 text-white font-medium rounded-lg hover:bg-green-600 disabled:opacity-50"
          >
            {confirmMutation.isPending ? "Bestätigen..." : "✓ Bestätigen"}
          </button>
        </div>

        {confirmMutation.isError && (
          <div className="p-3 bg-red-50 text-red-700 text-sm rounded">
            Fehler: {(confirmMutation.error as Error).message}
          </div>
        )}
      </div>
    );
  }

  // Main recording screen
  return (
    <div className="flex flex-col h-full gap-4 p-4 bg-white">
      <h2 className="text-lg font-bold">Leistung erfassen</h2>

      <div className="flex-1 space-y-3">
        {/* Quick LK Selection */}
        <div>
          {/* biome-ignore lint/a11y/noLabelWithoutControl: section heading for LK buttons below, not a form control label */}
          <label className="block text-sm font-medium text-gray-700 mb-2">Leistung</label>
          <div className="grid grid-cols-2 gap-2">
            {commonLKs?.map((lk) => (
              <button
                type="button"
                key={lk.id}
                onClick={() => setSelectedLK(lk.id)}
                className={`p-2 text-sm rounded border transition ${
                  selectedLK === lk.id
                    ? "bg-blue-500 text-white border-blue-600"
                    : "bg-gray-50 text-gray-900 border-gray-300 hover:bg-gray-100"
                }`}
              >
                <div className="font-medium">{lk.lkNumber}</div>
                <div className="text-xs opacity-75">{lk.bezeichnung}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Date/Time */}
        <div>
          {/* biome-ignore lint/a11y/noLabelWithoutControl: label for adjacent sibling date input below */}
          <label className="block text-sm font-medium text-gray-700 mb-2">Datum</label>
          <input
            type="date"
            value={performedAt}
            onChange={(e) => setPerformedAt(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          />
        </div>

        {/* Quantity */}
        <div>
          {/* biome-ignore lint/a11y/noLabelWithoutControl: section heading for quantity controls below */}
          <label className="block text-sm font-medium text-gray-700 mb-2">Menge</label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              className="px-3 py-2 bg-gray-200 rounded font-medium"
            >
              −
            </button>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number.parseInt(e.target.value) || 1))}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-center"
            />
            <button
              type="button"
              onClick={() => setQuantity(quantity + 1)}
              className="px-3 py-2 bg-gray-200 rounded font-medium"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {createMutation.isError && (
        <div className="p-3 bg-red-50 text-red-700 text-sm rounded">
          Fehler: {(createMutation.error as Error).message}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleCancel}
          disabled={createMutation.isPending}
          className="flex-1 px-4 py-3 bg-gray-200 text-gray-800 font-medium rounded-lg hover:bg-gray-300 disabled:opacity-50"
        >
          Abbrechen
        </button>
        <button
          type="button"
          onClick={handleCreate}
          disabled={!selectedLK || createMutation.isPending}
          className="flex-1 px-4 py-3 bg-blue-500 text-white font-medium rounded-lg hover:bg-blue-600 disabled:opacity-50"
        >
          {createMutation.isPending ? "Wird erfasst..." : "Erfassen"}
        </button>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import { Button } from "@/components/atoms/Button";
import { Modal } from "@/components/molecules/Modal";

// ─── Types ───────────────────────────────────────────────────────────────────

interface ImpactData {
  tours: number;
  patients: number;
  kvClaims: number;
}

// ─── Deactivate SubTenant Dialog ─────────────────────────────────────────────

export default function StandortDeaktivieren({
  isOpen,
  onClose,
  onConfirm,
  subTenantName,
  impactData,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  subTenantName: string;
  impactData: ImpactData;
}) {
  const [confirmText, setConfirmText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleConfirm = async () => {
    if (confirmText.toLowerCase().trim() !== "bestätigen") {
      return;
    }
    setSubmitting(true);
    try {
      // In real implementation, call API to deactivate sub-tenant
      // await apiClient.post(`/api/v1/sub-tenants/${subTenantId}/deactivate`);
      onConfirm();
      onClose();
    } catch (error) {
      console.error("Failed to deactivate sub-tenant:", error);
      // Handle error
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Standort deaktivieren">
      <div className="space-y-4">
        <p>
          Sie sind dabei, den Standort <strong>{subTenantName}</strong> zu deaktivieren. Dies hat
          Auswirkungen auf:
        </p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>{impactData.tours} Touren</li>
          <li>{impactData.patients} Patienten</li>
          <li>{impactData.kvClaims} KV-Claims</li>
        </ul>
        <p>Diese Daten bleiben erhalten, aber der Standort ist nicht mehr aktiv.</p>
        <p className="text-sm text-slate-500">
          Um die Deaktivierung zu bestätigen, geben Sie "bestätigen" ein:
        </p>
        <input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="bestätigen"
        />
        <div className="flex gap-2 justify-end pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={handleConfirm}
            disabled={confirmText.toLowerCase().trim() !== "bestätigen"}
            isLoading={submitting}
          >
            Deaktivieren
          </Button>
        </div>
      </div>
    </Modal>
  );
}

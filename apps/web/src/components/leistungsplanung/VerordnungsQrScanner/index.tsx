"use client";

import type React from "react";
import { useState, useCallback } from "react";
import { Modal } from "@/components/molecules/Modal";
import { Button } from "@/components/atoms/Button";
import { QrCamera } from "./QrCamera";
import { VerordnungsPreview } from "./VerordnungsPreview";
import { DataMismatchAlert } from "./DataMismatchAlert";
import {
  useParseVerordnungQr,
  useCreateVerordnung,
} from "@/hooks/useLeistungsplanung";
import type {
  VerordnungsParsedData,
  VerordnungMismatchField,
} from "@/lib/api/leistungsplanung";

type Phase = "scan" | "review";

interface VerordnungsQrScannerProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  planId?: string;
  onSuccess?: () => void;
}

export const VerordnungsQrScanner: React.FC<VerordnungsQrScannerProps> = ({
  isOpen,
  onClose,
  patientId,
  planId,
  onSuccess,
}) => {
  const [phase, setPhase] = useState<Phase>("scan");
  const [parsedData, setParsedData] = useState<VerordnungsParsedData | null>(
    null,
  );
  const [mismatches, setMismatches] = useState<VerordnungMismatchField[]>([]);
  const [stammdatenOverrides, setStammdatenOverrides] = useState<
    Record<string, string>
  >({});

  const parseQr = useParseVerordnungQr();
  const createVerordnung = useCreateVerordnung();

  const handleScan = useCallback(
    async (content: string) => {
      try {
        const result = await parseQr.mutateAsync(content);
        setParsedData(result.data);
        setMismatches(result.mismatches);
        setStammdatenOverrides({});
        setPhase("review");
      } catch {
        // keep scanning on error
      }
    },
    [parseQr.mutateAsync],
  );

  const handleSave = async () => {
    if (!parsedData) return;
    await createVerordnung.mutateAsync({
      patientId,
      parsedData,
      planId,
      stammdatenOverrides:
        Object.keys(stammdatenOverrides).length > 0
          ? stammdatenOverrides
          : undefined,
    });
    onSuccess?.();
    handleClose();
  };

  const handleClose = () => {
    setPhase("scan");
    setParsedData(null);
    setMismatches([]);
    setStammdatenOverrides({});
    onClose();
  };

  const handleRescan = () => {
    setParsedData(null);
    setMismatches([]);
    setStammdatenOverrides({});
    setPhase("scan");
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={phase === "scan" ? "Verordnung scannen" : "Verordnung prüfen"}
      closeOnBackdrop={false}
      footer={
        phase === "review" ? (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={handleRescan}
              className="flex-1"
            >
              Neu scannen
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleSave}
              isLoading={createVerordnung.isPending}
              className="flex-1"
            >
              Speichern
            </Button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-4">
        {phase === "scan" && (
          <>
            <QrCamera onScan={handleScan} active={isOpen && phase === "scan"} />
            {parseQr.isPending && (
              <p className="text-caption text-slate-500 text-center animate-pulse">
                QR-Code wird verarbeitet...
              </p>
            )}
            {parseQr.isError && (
              <p className="text-caption text-error-600 dark:text-error-400 text-center">
                Verarbeitung fehlgeschlagen. Bitte erneut versuchen.
              </p>
            )}
            <p className="text-caption text-slate-500 dark:text-slate-400 text-center">
              Halten Sie die Kamera auf den QR-Code der Verordnung.
            </p>
          </>
        )}

        {phase === "review" && parsedData && (
          <>
            <VerordnungsPreview data={parsedData} />
            <DataMismatchAlert
              mismatches={mismatches}
              onOverridesChange={setStammdatenOverrides}
            />
            {createVerordnung.isError && (
              <p className="text-caption text-error-600 dark:text-error-400 text-center">
                Speichern fehlgeschlagen. Bitte erneut versuchen.
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};

VerordnungsQrScanner.displayName = "VerordnungsQrScanner";

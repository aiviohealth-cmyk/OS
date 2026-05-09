"use client";

import type React from "react";
import { useState } from "react";
import { Modal } from "@/components/molecules/Modal";
import { Button } from "@/components/atoms/Button";
import {
  useFreigabeLeistungsplan,
  useRevokeFreigabe,
} from "@/hooks/useLeistungsplanung";
import type { Leistungsplan } from "@/lib/api/leistungsplanung";
import { ROLES } from "@/lib/auth";
import { useAuth } from "@/hooks/useAuth";

interface FreigabeModalProps {
  plan: Leistungsplan;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  hatAktiveTour?: boolean;
}

type Step = "confirm" | "final";

export const FreigabeModal: React.FC<FreigabeModalProps> = ({
  plan,
  isOpen,
  onClose,
  onSuccess,
  hatAktiveTour = false,
}) => {
  const { user } = useAuth();
  const [step, setStep] = useState<Step>("confirm");
  const [notiz, setNotiz] = useState("");

  const freigabe = useFreigabeLeistungsplan(plan.id);
  const revoke = useRevokeFreigabe(plan.id);

  const canFreigabe = user?.role === ROLES.PDL || user?.role === ROLES.GF;

  const isRevoke = plan.status === "freigegeben";

  const handleClose = () => {
    setStep("confirm");
    setNotiz("");
    onClose();
  };

  const handleFirstConfirm = () => {
    setStep("final");
  };

  const handleFreigabe = async () => {
    await freigabe.mutateAsync({ notiz: notiz || undefined });
    onSuccess?.();
    handleClose();
  };

  const handleRevoke = async () => {
    await revoke.mutateAsync();
    onSuccess?.();
    handleClose();
  };

  if (!canFreigabe) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isRevoke ? "Freigabe zurückziehen" : "Leistungsplanung freigeben"}
      closeOnBackdrop={false}
      footer={
        step === "confirm" ? (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={handleClose}
              className="flex-1"
            >
              Abbrechen
            </Button>
            <Button
              variant={isRevoke ? "danger" : "primary"}
              size="md"
              onClick={handleFirstConfirm}
              className="flex-1"
            >
              {isRevoke ? "Zurückziehen" : "Freigeben"}
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="md"
              onClick={() => setStep("confirm")}
              className="flex-1"
            >
              Zurück
            </Button>
            <Button
              variant={isRevoke ? "danger" : "primary"}
              size="md"
              isLoading={freigabe.isPending || revoke.isPending}
              onClick={isRevoke ? handleRevoke : handleFreigabe}
              className="flex-1"
            >
              {isRevoke ? "Jetzt zurückziehen" : "Jetzt freigeben"}
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-4">
        {isRevoke ? (
          <>
            <p className="text-body text-slate-700 dark:text-slate-300">
              Diese Planung wird auf <strong>Entwurf</strong> zurückgesetzt.
            </p>
            {hatAktiveTour && (
              <div
                role="alert"
                className="rounded-lg bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-700 px-4 py-3"
              >
                <p className="text-body font-semibold text-error-800 dark:text-error-300">
                  Achtung: Aktive Touren vorhanden
                </p>
                <p className="text-caption text-error-700 dark:text-error-400 mt-1">
                  Für diese Planung existieren bereits Touren. Das Zurückziehen
                  der Freigabe kann die Tourenplanung beeinflussen.
                </p>
              </div>
            )}
          </>
        ) : (
          <>
            {step === "confirm" && (
              <>
                <p className="text-body text-slate-700 dark:text-slate-300">
                  Diese Planung wird verbindlich und in die Tourenplanung
                  übernommen.
                </p>
                <div>
                  <label
                    htmlFor="freigabe-notiz"
                    className="block text-caption font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Notiz (optional)
                  </label>
                  <textarea
                    id="freigabe-notiz"
                    value={notiz}
                    onChange={(e) => setNotiz(e.target.value)}
                    rows={3}
                    placeholder="Optionale Anmerkung zur Freigabe..."
                    className="
                      w-full rounded-md border border-slate-300 dark:border-slate-600
                      bg-white dark:bg-slate-900 text-body text-slate-900 dark:text-slate-50
                      px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500
                      resize-none
                    "
                  />
                </div>
              </>
            )}

            {step === "final" && (
              <div className="rounded-lg bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-700 px-4 py-3">
                <p className="text-body font-semibold text-primary-900 dark:text-primary-200">
                  Freigabe bestätigen
                </p>
                <p className="text-caption text-primary-700 dark:text-primary-300 mt-1">
                  Die Leistungsplanung von <strong>{plan.titel}</strong> wird
                  verbindlich freigegeben und automatisch in die Tourenplanung
                  übernommen. Diese Aktion kann nicht ohne Weiteres rückgängig
                  gemacht werden.
                </p>
              </div>
            )}
          </>
        )}

        {(freigabe.isError || revoke.isError) && (
          <p className="text-caption text-error-600 dark:text-error-400 text-center">
            Fehler aufgetreten. Bitte erneut versuchen.
          </p>
        )}
      </div>
    </Modal>
  );
};

FreigabeModal.displayName = "FreigabeModal";

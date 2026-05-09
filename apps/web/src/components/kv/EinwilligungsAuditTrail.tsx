"use client";

import type React from "react";
import { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { Button } from "@/components/atoms/Button";
import { listAnnexes, revokeAnnex } from "@/lib/api/kv";
import type { AnnexType, ContractAnnex } from "@/lib/api/kv";

const ANNEX_LABELS: Record<AnnexType, { label: string; feature: string }> = {
  a: { label: "Anhang A", feature: "Sprachaufzeichnung" },
  b: { label: "Anhang B", feature: "Fotoaufnahmen" },
  c: { label: "Anhang C", feature: "KI-Verarbeitung" },
  d: { label: "Anhang D", feature: "Datenschutz-Grundeinwilligung" },
};

const ALL_TYPES: AnnexType[] = ["a", "b", "c", "d"];

interface RevokeDialogProps {
  annexLabel: string;
  feature: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading: boolean;
}

const RevokeDialog: React.FC<RevokeDialogProps> = ({
  annexLabel,
  feature,
  onConfirm,
  onCancel,
  loading,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onCancel={onCancel}
      className="rounded-lg shadow-xl max-w-sm w-full p-6 space-y-4 bg-white dark:bg-slate-800 backdrop:bg-black/50"
    >
      <h3 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
        Wirklich widerrufen?
      </h3>
      <p className="text-sm text-slate-700 dark:text-slate-300">
        Sie sind dabei, die Einwilligung für <strong>{annexLabel}</strong> zu
        widerrufen.
      </p>
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-md px-4 py-3">
        <p className="text-sm text-amber-800 dark:text-amber-300 font-medium">
          Feature <em>{feature}</em> wird sofort deaktiviert.
        </p>
      </div>
      <div className="flex gap-3 justify-end">
        <Button
          variant="secondary"
          size="md"
          onClick={onCancel}
          disabled={loading}
          type="button"
        >
          Abbrechen
        </Button>
        <Button
          variant="danger"
          size="md"
          onClick={onConfirm}
          isLoading={loading}
          type="button"
        >
          Widerrufen
        </Button>
      </div>
    </dialog>
  );
};

RevokeDialog.displayName = "RevokeDialog";

interface EinwilligungsAuditTrailProps {
  contractId: string;
  refreshKey?: number;
}

export const EinwilligungsAuditTrail: React.FC<
  EinwilligungsAuditTrailProps
> = ({ contractId, refreshKey }) => {
  const [annexes, setAnnexes] = useState<ContractAnnex[]>([]);
  const [revoking, setRevoking] = useState<AnnexType | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState<AnnexType | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await listAnnexes(contractId);
      setAnnexes(data);
    } catch {
      // gracefully degrade if annex endpoint not yet implemented
    }
  }, [contractId]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: refreshKey is an external trigger, intentionally included
  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const getAnnex = (type: AnnexType): ContractAnnex | undefined =>
    annexes.find((a) => a.annexType === type);

  const handleRevoke = async (type: AnnexType) => {
    setRevoking(type);
    setError(null);
    try {
      await revokeAnnex(contractId, type);
      await load();
    } catch {
      setError("Widerruf konnte nicht gespeichert werden.");
    } finally {
      setRevoking(null);
      setConfirmRevoke(null);
    }
  };

  const hasSomeSigned = annexes.some((a) => a.status === "signed");
  const hasSomeData = annexes.length > 0;

  if (!hasSomeData) return null;

  return (
    <>
      {confirmRevoke && (
        <RevokeDialog
          annexLabel={ANNEX_LABELS[confirmRevoke].label}
          feature={ANNEX_LABELS[confirmRevoke].feature}
          onConfirm={() => handleRevoke(confirmRevoke)}
          onCancel={() => setConfirmRevoke(null)}
          loading={revoking === confirmRevoke}
        />
      )}

      <Card>
        <CardHeader>
          <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
            Einwilligungen
          </h2>
        </CardHeader>
        <CardContent className="space-y-0">
          {error && (
            <div className="mb-3 bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 rounded-md px-4 py-3 text-sm text-error-700 dark:text-error-300">
              {error}
            </div>
          )}

          {ALL_TYPES.map((type) => {
            const annex = getAnnex(type);
            const meta = ANNEX_LABELS[type];
            const status = annex?.status ?? "pending";

            const statusBadge = {
              signed: (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-success-700 dark:text-success-400 bg-success-50 dark:bg-success-900/20 border border-success-200 dark:border-success-800 rounded-full px-2 py-0.5">
                  ✓ Unterzeichnet
                </span>
              ),
              revoked: (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full px-2 py-0.5">
                  Widerrufen
                </span>
              ),
              pending: (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-full px-2 py-0.5">
                  Ausstehend
                </span>
              ),
            }[status];

            return (
              <div
                key={type}
                className="flex items-start justify-between py-3 border-b border-slate-100 dark:border-slate-800 last:border-0 gap-3"
              >
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {meta.label}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {meta.feature}
                    </span>
                  </div>
                  {statusBadge}
                  {annex?.signedAt && status !== "revoked" && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(annex.signedAt).toLocaleString("de-DE", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {annex.deviceInfo && ` · ${annex.deviceInfo}`}
                    </p>
                  )}
                  {annex?.revokedAt && status === "revoked" && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Widerrufen am{" "}
                      {new Date(annex.revokedAt).toLocaleDateString("de-DE", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })}
                    </p>
                  )}
                  {annex?.signerName && status === "signed" && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {annex.signerName}
                    </p>
                  )}
                </div>

                {status === "signed" && (
                  <button
                    type="button"
                    onClick={() => setConfirmRevoke(type)}
                    disabled={revoking !== null}
                    className="shrink-0 text-xs text-error-600 dark:text-error-400 hover:underline min-h-[44px] flex items-center px-2"
                  >
                    Widerrufen
                  </button>
                )}
              </div>
            );
          })}

          {!hasSomeSigned && (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-2">
              Noch keine Einwilligungen unterzeichnet.
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
};

EinwilligungsAuditTrail.displayName = "EinwilligungsAuditTrail";

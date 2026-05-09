"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  useLeistungsplan,
  useUpdateLeistungsplan,
  useLeistungskomplexe,
} from "@/hooks/useLeistungsplanung";
import { CarePlanEditor } from "../CarePlanEditor";
import { LeistungsplanungStatusBadge } from "../LeistungsplanungStatusBadge";
import { FreigabeModal } from "../FreigabeModal";
import { VerordnungsQrScanner } from "../VerordnungsQrScanner";
import { Button } from "@/components/atoms/Button";
import type { LeistungItem } from "@/lib/api/leistungsplanung";
import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";

interface CarePlanDetailScreenProps {
  patientId: string;
  planId: string;
}

export function CarePlanDetailScreen({
  patientId,
  planId,
}: CarePlanDetailScreenProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { data: plan, isLoading, isError, refetch } = useLeistungsplan(planId);
  const { data: lkItems = [] } = useLeistungskomplexe();
  const update = useUpdateLeistungsplan(planId);

  const [leistungen, setLeistungen] = useState<LeistungItem[]>([]);
  const [freigabeOpen, setFreigabeOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (plan) {
      setLeistungen(plan.leistungen);
      setDirty(false);
    }
  }, [plan]);

  const handleLeistungenChange = (next: LeistungItem[]) => {
    setLeistungen(next);
    setDirty(true);
  };

  const handleSave = async () => {
    await update.mutateAsync({
      leistungen: leistungen.map(({ id: _id, lk: _lk, ...rest }) => rest),
    });
    setDirty(false);
  };

  const canFreigabe = user?.role === ROLES.PDL || user?.role === ROLES.GF;
  const isEntwurf = plan?.status === "entwurf";

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isError || !plan) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col items-center justify-center gap-3 p-8">
        <p className="text-body text-slate-600 dark:text-slate-400">
          Plan nicht gefunden.
        </p>
        <Button variant="secondary" size="md" onClick={() => router.back()}>
          Zurück
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-24">
      <header className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 py-3">
        <div className="flex items-center gap-3 max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => router.back()}
            className="min-h-touch min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            aria-label="Zurück"
          >
            ←
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-h2 font-bold text-slate-900 dark:text-slate-50 truncate">
              {plan.titel}
            </h1>
          </div>
          <LeistungsplanungStatusBadge status={plan.status} />
        </div>
      </header>

      <main className="px-4 py-4 space-y-5 max-w-2xl mx-auto">
        {/* Action bar */}
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setScannerOpen(true)}
            aria-label="Verordnung scannen"
          >
            QR-Scan
          </Button>
          {canFreigabe && (
            <Button
              variant={plan.status === "freigegeben" ? "danger" : "primary"}
              size="sm"
              onClick={() => setFreigabeOpen(true)}
            >
              {plan.status === "freigegeben"
                ? "Freigabe zurückziehen"
                : "Freigeben"}
            </Button>
          )}
        </div>

        {/* Editor */}
        <section>
          <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50 mb-3">
            Leistungen
          </h2>
          <CarePlanEditor
            leistungen={leistungen}
            lkItems={lkItems}
            onChange={handleLeistungenChange}
            disabled={plan.status === "freigegeben"}
          />
        </section>

        {update.isError && (
          <p className="text-caption text-error-600 dark:text-error-400 text-center">
            Speichern fehlgeschlagen.
          </p>
        )}
      </main>

      {/* Sticky save bar */}
      {dirty && isEntwurf && (
        <div className="fixed bottom-0 inset-x-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 px-4 py-3 flex gap-2 max-w-2xl mx-auto">
          <Button
            variant="secondary"
            size="md"
            className="flex-1"
            onClick={() => {
              setLeistungen(plan.leistungen);
              setDirty(false);
            }}
          >
            Verwerfen
          </Button>
          <Button
            variant="primary"
            size="md"
            className="flex-1"
            isLoading={update.isPending}
            onClick={handleSave}
          >
            Speichern
          </Button>
        </div>
      )}

      <FreigabeModal
        plan={plan}
        isOpen={freigabeOpen}
        onClose={() => setFreigabeOpen(false)}
        onSuccess={() => refetch()}
      />

      <VerordnungsQrScanner
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        patientId={patientId}
        planId={planId}
        onSuccess={() => refetch()}
      />
    </div>
  );
}

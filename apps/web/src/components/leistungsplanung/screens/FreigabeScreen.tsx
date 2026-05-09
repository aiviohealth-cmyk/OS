"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useLeistungsplan } from "@/hooks/useLeistungsplanung";
import { LeistungsplanungStatusBadge } from "../LeistungsplanungStatusBadge";
import { FreigabeModal } from "../FreigabeModal";
import { Button } from "@/components/atoms/Button";

interface FreigabeScreenProps {
  patientId: string;
  planId: string;
}

export function FreigabeScreen({ patientId, planId }: FreigabeScreenProps) {
  const router = useRouter();
  const { data: plan, isLoading, isError, refetch } = useLeistungsplan(planId);
  const [modalOpen, setModalOpen] = useState(false);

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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      <header className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="min-h-touch min-w-[44px] flex items-center justify-center text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          aria-label="Zurück"
        >
          ←
        </button>
        <h1 className="text-h2 font-bold text-slate-900 dark:text-slate-50 flex-1 truncate">
          Freigabe
        </h1>
      </header>

      <main className="px-4 py-4 space-y-5 max-w-2xl mx-auto">
        {/* Plan summary */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
                {plan.titel}
              </p>
              <p className="text-caption text-slate-500 dark:text-slate-400 mt-0.5">
                {plan.leistungen.length} Leistung
                {plan.leistungen.length !== 1 ? "en" : ""}
              </p>
            </div>
            <LeistungsplanungStatusBadge status={plan.status} />
          </div>

          {plan.freigabe && (
            <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
              <p className="text-caption text-slate-500 dark:text-slate-400">
                Freigegeben am{" "}
                {new Date(plan.freigabe.freigegebenAm).toLocaleDateString(
                  "de-DE",
                )}
                {" von "}
                {plan.freigabe.freigegebenVon}
              </p>
              {plan.freigabe.notiz && (
                <p className="text-caption text-slate-600 dark:text-slate-400 mt-1 italic">
                  „{plan.freigabe.notiz}"
                </p>
              )}
            </div>
          )}
        </div>

        {/* Info box */}
        {plan.status === "entwurf" ? (
          <div className="rounded-lg bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-700 px-4 py-3">
            <p className="text-body font-semibold text-primary-900 dark:text-primary-200">
              Bereit zur Freigabe
            </p>
            <p className="text-caption text-primary-700 dark:text-primary-300 mt-1">
              Nach der Freigabe wird dieser Plan verbindlich und in die
              Tourenplanung übernommen.
            </p>
          </div>
        ) : (
          <div className="rounded-lg bg-success-50 dark:bg-success-900/20 border border-success-200 dark:border-success-700 px-4 py-3">
            <p className="text-body font-semibold text-success-900 dark:text-success-200">
              Dieser Plan ist freigegeben
            </p>
            <p className="text-caption text-success-700 dark:text-success-300 mt-1">
              Die Leistungen werden aktiv in der Tourenplanung berücksichtigt.
            </p>
          </div>
        )}

        <Button
          variant={plan.status === "freigegeben" ? "danger" : "primary"}
          size="lg"
          fullWidth
          onClick={() => setModalOpen(true)}
        >
          {plan.status === "freigegeben"
            ? "Freigabe zurückziehen"
            : "Leistungsplanung freigeben"}
        </Button>
      </main>

      <FreigabeModal
        plan={plan}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          refetch();
          router.push(`/patients/${patientId}/leistungsplanung/${planId}`);
        }}
      />
    </div>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  useLeistungsplaene,
  usePflegebudget,
} from "@/hooks/useLeistungsplanung";
import { PflegebudgetWidget } from "../PflegebudgetWidget";
import { LeistungsplanungStatusBadge } from "../LeistungsplanungStatusBadge";
import { VerordnungsQrScanner } from "../VerordnungsQrScanner";
import { Button } from "@/components/atoms/Button";

interface LeistungsplanungOverviewProps {
  patientId: string;
}

function currentMonthIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function LeistungsplanungOverview({
  patientId,
}: LeistungsplanungOverviewProps) {
  const {
    data: plaene,
    isLoading,
    isError,
    refetch,
  } = useLeistungsplaene(patientId);
  const { data: budget } = usePflegebudget(patientId, currentMonthIso());
  const [scannerOpen, setScannerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center justify-between">
        <h1 className="text-h2 font-bold text-slate-900 dark:text-slate-50">
          Leistungsplanung
        </h1>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setScannerOpen(true)}
            aria-label="Verordnung scannen"
          >
            QR
          </Button>
          <Link href={`/patients/${patientId}/leistungsplanung/new`}>
            <Button variant="primary" size="sm">
              + Neu
            </Button>
          </Link>
        </div>
      </header>

      <main className="px-4 py-4 space-y-4 max-w-2xl mx-auto">
        {/* Budget Widget */}
        {budget && <PflegebudgetWidget budget={budget} />}

        {/* Plans list */}
        <section>
          <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50 mb-3">
            Pläne
          </h2>

          {isLoading && (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-16 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse"
                />
              ))}
            </div>
          )}

          {isError && (
            <div className="rounded-lg bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-700 p-4 text-center">
              <p className="text-body text-error-700 dark:text-error-300">
                Fehler beim Laden.
              </p>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refetch()}
                className="mt-2"
              >
                Erneut versuchen
              </Button>
            </div>
          )}

          {!isLoading && !isError && plaene && plaene.length === 0 && (
            <div className="rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-700 p-8 text-center">
              <p className="text-body text-slate-500 dark:text-slate-400">
                Noch kein Leistungsplan vorhanden.
              </p>
              <Link href={`/patients/${patientId}/leistungsplanung/new`}>
                <Button variant="primary" size="md" className="mt-3">
                  Ersten Plan erstellen
                </Button>
              </Link>
            </div>
          )}

          {plaene && plaene.length > 0 && (
            <ul className="space-y-2">
              {plaene.map((plan) => (
                <li key={plan.id}>
                  <Link
                    href={`/patients/${patientId}/leistungsplanung/${plan.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-body font-medium text-slate-900 dark:text-slate-50 truncate">
                        {plan.titel}
                      </p>
                      <p className="text-caption text-slate-500 dark:text-slate-400 mt-0.5">
                        {plan.leistungen.length} Leistung
                        {plan.leistungen.length !== 1 ? "en" : ""}
                      </p>
                    </div>
                    <LeistungsplanungStatusBadge status={plan.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <VerordnungsQrScanner
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        patientId={patientId}
        onSuccess={() => refetch()}
      />
    </div>
  );
}

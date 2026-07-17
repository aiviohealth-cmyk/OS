"use client";

import { useState, useEffect, useCallback } from "react";
import type { GkvOutdatedResponse } from "@/lib/api/admin";
import { getGkvOutdatedEntries, acceptGkvChanges } from "@/lib/api/admin";
import { useKIAssistant } from "./KIAssistantContext";
import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { toast } from "@/components/ui/Toaster";
import { AlertTriangle, CheckCircle, Sparkle, X } from "lucide-react";

export function KIAssistantPanel() {
  const { isOpen, closeAssistant } = useKIAssistant();
  const [data, setData] = useState<GkvOutdatedResponse | null>(null);
  const [loadingHint, setLoadingHint] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);

  const fetchOutdatedEntries = useCallback(async () => {
    setLoadingHint(true);
    try {
      const result = await getGkvOutdatedEntries();
      if (result.totalCount > 0) {
        setData(result);
      } else {
        setData(null);
      }
    } catch {
      setData(null);
    } finally {
      setLoadingHint(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setAccepted(false);
      fetchOutdatedEntries();
    }
  }, [isOpen, fetchOutdatedEntries]);

  const handleAccept = async () => {
    setAccepting(true);
    try {
      const result = await acceptGkvChanges();
      if (result.success) {
        setAccepted(true);
        setData(null);
        toast.success(
          `${result.acceptedCount} Änderung(en) für ${result.updated} Kasse(n) übernommen.`
        );
      } else {
        toast.error(result.message || "Übernahme fehlgeschlagen.");
      }
    } catch {
      toast.error("Fehler bei der Übernahme der Änderungen.");
    } finally {
      setAccepting(false);
    }
  };

  if (!isOpen) return null;

  const hasOutdatedEntries = !loadingHint && !accepted && data && data.outdatedEntries.length > 0;
  const uniqueKassen = data ? [...new Set(data.outdatedEntries.map((e) => e.gkvName))] : [];
  const betroffeneKassen = uniqueKassen.length;
  const beispielName = uniqueKassen[0];

  return (
    <div className="fixed inset-0 z-50 flex">
      <BackdropOverlay onClick={closeAssistant} />

      <dialog
        open
        className="
          relative z-10 m-0
          max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:max-h-[85vh] max-md:rounded-t-2xl max-md:shadow-[0_-8px_40px_rgba(0,0,0,0.15)]
          md:ml-auto md:h-full md:w-full md:max-w-md md:shadow-2xl md:rounded-none
          bg-white dark:bg-[var(--surface-raised)] flex flex-col border-0
        "
        aria-modal="true"
        aria-labelledby="ki-assistant-title"
      >
        <div className="md:hidden flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-gray-300" />
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Sparkle className="h-5 w-5 text-[var(--brand-ink)]" />
            <h2
              id="ki-assistant-title"
              className="text-lg font-semibold text-gray-900 dark:text-gray-100"
            >
              KI-Assistent
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAssistant}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
            aria-label="Schließen"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {loadingHint && (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <div className="p-4 rounded-full bg-[var(--surface-warm-2)]">
                <Sparkle className="h-8 w-8 text-[var(--brand-ink)] animate-pulse" />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                Prüfe auf aktuelle Daten...
              </p>
            </div>
          )}

          {!loadingHint && hasOutdatedEntries && (
            <div role="alert" className="p-4 rounded-lg border border-warning bg-warning-100">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-warning-800">
                    Für {betroffeneKassen} Kasse{betroffeneKassen !== 1 ? "n" : ""} in Ihrem System
                    liegen aktuellere Daten vor
                    {beispielName && (
                      <>
                        &nbsp;(z.B. neue Adresse für &ldquo;
                        <span className="font-semibold">{beispielName}</span>
                        &rdquo;)
                      </>
                    )}
                    . Soll ich diese direkt übernehmen?
                  </p>
                  <button
                    type="button"
                    onClick={handleAccept}
                    disabled={accepting}
                    className="mt-3 inline-flex items-center justify-center min-h-[44px] px-4 py-2 bg-brand-ink text-white rounded hover:bg-brand-slate transition-colors disabled:opacity-50 text-sm font-medium"
                  >
                    {accepting ? "Übernehme..." : "Ja, übernehmen"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {!loadingHint && !hasOutdatedEntries && !accepted && (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <div className="p-4 rounded-full bg-[var(--surface-warm-2)]">
                <CheckCircle className="h-8 w-8 text-success" />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-xs">
                Alle GKV-Daten sind aktuell. Es gibt aktuell nichts zu tun.
              </p>
            </div>
          )}

          {accepted && (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <div className="p-4 rounded-full bg-green-50">
                <CheckCircle className="h-8 w-8 text-success" />
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center max-w-xs">
                Änderungen wurden übernommen. Alle GKV-Daten sind jetzt aktuell.
              </p>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-900/60 flex-shrink-0">
          <p className="text-xs text-gray-400 dark:text-gray-500 text-center">
            KI-Assistent prüft automatisch auf veraltete GKV-Stammdaten.
          </p>
        </div>
      </dialog>
    </div>
  );
}

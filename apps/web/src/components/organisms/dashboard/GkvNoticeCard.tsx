"use client";

import { useState, useEffect, useCallback } from "react";
import type { GkvOutdatedResponse } from "@/lib/api/admin";
import { getGkvOutdatedEntries, acceptGkvChanges } from "@/lib/api/admin";
import { toast } from "@/components/ui/Toaster";
import { AlertTriangle } from "lucide-react";

export function GkvNoticeCard() {
  const [data, setData] = useState<GkvOutdatedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const result = await getGkvOutdatedEntries();
      if (result.totalCount > 0) {
        setData(result);
      } else {
        setData(null);
      }
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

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

  if (loading || accepted || !data || data.outdatedEntries.length === 0) {
    return null;
  }

  const uniqueKassen = [...new Set(data.outdatedEntries.map((e) => e.gkvName))];
  const betroffeneKassen = uniqueKassen.length;
  const beispielName = uniqueKassen[0];

  return (
    <div role="alert" className="rounded-xl border border-warning bg-warning-100 p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-warning-800">
            Für {betroffeneKassen} Kasse{betroffeneKassen !== 1 ? "n" : ""} in Ihrem System liegen
            aktuellere Daten vor
            {beispielName && (
              <>
                &nbsp;(z.B. neue Adresse für &ldquo;
                <span className="font-semibold">{beispielName}</span>
                &rdquo;)
              </>
            )}
            .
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
  );
}

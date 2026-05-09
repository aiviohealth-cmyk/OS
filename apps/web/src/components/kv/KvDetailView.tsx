"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { Button } from "@/components/atoms/Button";
import { KvStatusBadge } from "./KvStatusBadge";
import { EstimateItemRow } from "./EstimateItemRow";
import {
  getEstimate,
  sendEstimate,
  acceptEstimate,
  rejectEstimate,
  leistungsartLabel,
  getEstimatePdfUrl,
} from "@/lib/api/kv";
import type { EstimateWithItems } from "@/lib/api/kv";

interface KvDetailViewProps {
  id: string;
}

export const KvDetailView: React.FC<KvDetailViewProps> = ({ id }) => {
  const router = useRouter();
  const [estimate, setEstimate] = useState<EstimateWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getEstimate(id);
      setEstimate(data);
    } catch {
      setError("Kostenvoranschlag konnte nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (action: "send" | "accept" | "reject") => {
    setActionLoading(true);
    try {
      if (action === "send") await sendEstimate(id);
      else if (action === "accept") await acceptEstimate(id);
      else await rejectEstimate(id);
      await load();
    } catch {
      setError("Aktion fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <p className="text-body text-slate-500 dark:text-slate-400">
          Wird geladen…
        </p>
      </div>
    );
  }

  if (error || !estimate) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <p className="text-body text-error-600 dark:text-error-400">
            {error ?? "Nicht gefunden"}
          </p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => router.push("/kv")}
          >
            Zurück zur Liste
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/kv")}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 dark:text-slate-400"
            aria-label="Zurück"
          >
            ←
          </button>
          <div className="flex-1">
            <h1 className="text-h2 font-bold text-slate-900 dark:text-slate-50">
              {estimate.estimateNumber}
            </h1>
          </div>
          <KvStatusBadge status={estimate.status} size="sm" />
        </div>
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Overview */}
        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
              Übersicht
            </h2>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">
                  Leistungsart
                </dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {leistungsartLabel(estimate.leistungsart)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">
                  Gültig von
                </dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {new Date(estimate.validFrom).toLocaleDateString("de-DE")}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500 dark:text-slate-400">
                  Gültig bis
                </dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100">
                  {new Date(estimate.validTo).toLocaleDateString("de-DE")}
                </dd>
              </div>
              {estimate.notes && (
                <div>
                  <dt className="text-slate-500 dark:text-slate-400 mb-1">
                    Notizen
                  </dt>
                  <dd className="text-slate-900 dark:text-slate-100">
                    {estimate.notes}
                  </dd>
                </div>
              )}
            </dl>
          </CardContent>
        </Card>

        {/* Items */}
        <Card>
          <CardHeader>
            <h2 className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
              Leistungspositionen ({estimate.items.length})
            </h2>
          </CardHeader>
          <CardContent>
            {estimate.items.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Keine Positionen vorhanden.
              </p>
            ) : (
              estimate.items.map((item) => (
                <EstimateItemRow key={item.id} item={item} />
              ))
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="space-y-2">
          {estimate.status === "draft" && (
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => handleAction("send")}
              disabled={actionLoading}
            >
              KV absenden
            </Button>
          )}
          {estimate.status === "sent" && (
            <div className="flex gap-3">
              <Button
                variant="primary"
                size="lg"
                className="flex-1"
                onClick={() => handleAction("accept")}
                disabled={actionLoading}
              >
                Akzeptieren
              </Button>
              <Button
                variant="secondary"
                size="lg"
                className="flex-1"
                onClick={() => handleAction("reject")}
                disabled={actionLoading}
              >
                Ablehnen
              </Button>
            </div>
          )}
          {estimate.status === "accepted" && (
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => router.push(`/kv/${id}/vertrag`)}
            >
              Pflegevertrag erstellen
            </Button>
          )}
          <a
            href={getEstimatePdfUrl(id)}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center py-3 text-sm font-medium text-primary-600 dark:text-primary-400 hover:underline min-h-[44px] flex items-center justify-center"
          >
            PDF herunterladen
          </a>
        </div>
      </div>
    </div>
  );
};

KvDetailView.displayName = "KvDetailView";

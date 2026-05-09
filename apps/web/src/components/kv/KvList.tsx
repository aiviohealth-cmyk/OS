"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { KvStatusBadge } from "./KvStatusBadge";
import { listEstimates, leistungsartLabel } from "@/lib/api/kv";
import type { Estimate, EstimateStatus, Leistungsart } from "@/lib/api/kv";

const STATUS_FILTERS: Array<{ value: EstimateStatus | "all"; label: string }> =
  [
    { value: "all", label: "Alle" },
    { value: "draft", label: "Entwurf" },
    { value: "sent", label: "Gesendet" },
    { value: "accepted", label: "Akzeptiert" },
    { value: "rejected", label: "Abgelehnt" },
  ];

export const KvList: React.FC = () => {
  const router = useRouter();
  const [estimates, setEstimates] = useState<Estimate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<EstimateStatus | "all">(
    "all",
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listEstimates(
        statusFilter !== "all" ? { status: statusFilter } : undefined,
      );
      setEstimates(data);
    } catch {
      setError("Kostenvoranschläge konnten nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = search
    ? estimates.filter(
        (e) =>
          e.estimateNumber.toLowerCase().includes(search.toLowerCase()) ||
          leistungsartLabel(e.leistungsart)
            .toLowerCase()
            .includes(search.toLowerCase()),
      )
    : estimates;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-h2 font-bold text-slate-900 dark:text-slate-50">
            Kostenvoranschläge
          </h1>
          <Button
            size="sm"
            variant="primary"
            onClick={() => router.push("/kv/neu")}
          >
            + Neu
          </Button>
        </div>
        <Input
          id="kv-search"
          type="text"
          placeholder="Nach Nummer oder Leistungsart suchen..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="flex gap-2 mt-3 overflow-x-auto pb-1 scrollbar-hide">
          {STATUS_FILTERS.map((f) => (
            <button
              type="button"
              key={f.value}
              onClick={() => setStatusFilter(f.value as EstimateStatus | "all")}
              className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
                statusFilter === f.value
                  ? "bg-primary-600 text-white"
                  : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-3">
        <p className="text-caption text-slate-500 dark:text-slate-400">
          {filtered.length} Einträge
        </p>

        {loading ? (
          <div className="text-center py-12 text-body text-slate-500 dark:text-slate-400">
            Wird geladen…
          </div>
        ) : error ? (
          <div className="text-center py-12 space-y-3">
            <p className="text-body text-error-600 dark:text-error-400">
              {error}
            </p>
            <Button size="sm" variant="secondary" onClick={load}>
              Erneut versuchen
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-body text-slate-500 dark:text-slate-400">
              {search ? "Keine Ergebnisse" : "Noch keine Kostenvoranschläge"}
            </p>
          </div>
        ) : (
          filtered.map((est) => (
            <Card
              key={est.id}
              className="cursor-pointer hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
              onClick={() => router.push(`/kv/${est.id}`)}
            >
              <CardHeader className="pb-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-h3 font-semibold text-slate-900 dark:text-slate-50">
                    {est.estimateNumber}
                  </p>
                  <KvStatusBadge status={est.status} size="sm" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  {leistungsartLabel(est.leistungsart)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Gültig: {new Date(est.validFrom).toLocaleDateString("de-DE")}{" "}
                  – {new Date(est.validTo).toLocaleDateString("de-DE")}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

KvList.displayName = "KvList";

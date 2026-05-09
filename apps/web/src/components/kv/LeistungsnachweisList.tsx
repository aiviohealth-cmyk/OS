"use client";

import type React from "react";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { Input } from "@/components/atoms/Input";
import { Button } from "@/components/atoms/Button";
import { LnStatusBadge } from "./LnStatusBadge";
import { listServiceRecords } from "@/lib/api/kv";
import type { Leistungsnachweis, LeistungsnachweisStatus } from "@/lib/api/kv";

<<<<<<< HEAD
const STATUS_FILTERS: Array<{ value: LeistungsnachweisStatus | "all"; label: string }> = [
=======
const STATUS_FILTERS: Array<{
  value: LeistungsnachweisStatus | "all";
  label: string;
}> = [
>>>>>>> develop
  { value: "all", label: "Alle" },
  { value: "draft", label: "Entwurf" },
  { value: "signed", label: "Unterzeichnet" },
  { value: "submitted", label: "Eingereicht" },
  { value: "billed", label: "Abgerechnet" },
];

export const LeistungsnachweisList: React.FC = () => {
  const router = useRouter();
  const [records, setRecords] = useState<Leistungsnachweis[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [statusFilter, setStatusFilter] = useState<LeistungsnachweisStatus | "all">("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listServiceRecords({
        status: statusFilter !== "all" ? statusFilter : undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setRecords(data);
    } catch {
      setError("Leistungsnachweise konnten nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, dateFrom, dateTo]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 z-10">
        <h1 className="text-h2 font-bold text-slate-900 dark:text-slate-50 mb-3">
          Leistungsnachweise
        </h1>

        {/* Date filters */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <Input
            id="dateFrom"
            label=""
            type="date"
            placeholder="Von"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
          <Input
            id="dateTo"
            label=""
            type="date"
            placeholder="Bis"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>

        {/* Status filter tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {STATUS_FILTERS.map((f) => (
            <button
              type="button"
              key={f.value}
              onClick={() => setStatusFilter(f.value as LeistungsnachweisStatus | "all")}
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
        <p className="text-caption text-slate-500 dark:text-slate-400">{records.length} Einträge</p>

        {loading ? (
          <div className="text-center py-12 text-body text-slate-500 dark:text-slate-400">
            Wird geladen…
          </div>
        ) : error ? (
          <div className="text-center py-12 space-y-3">
            <p className="text-body text-error-600 dark:text-error-400">{error}</p>
            <Button size="sm" variant="secondary" onClick={load}>
              Erneut versuchen
            </Button>
          </div>
        ) : records.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-body text-slate-500 dark:text-slate-400">
              Keine Leistungsnachweise gefunden.
            </p>
          </div>
        ) : (
          records.map((rec) => (
            <Card
              key={rec.id}
              className="cursor-pointer hover:border-primary-300 dark:hover:border-primary-700 transition-colors"
              onClick={() => router.push(`/leistungsnachweise/${rec.id}`)}
            >
              <CardHeader className="pb-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {new Date(rec.serviceDate).toLocaleDateString("de-DE")}
                  </p>
                  <LnStatusBadge status={rec.status} size="sm" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pflegevertrag: {rec.pflegevertragId.slice(0, 8)}…
                </p>
                {rec.signedAt && (
                  <p className="text-xs text-success-600 dark:text-success-400 mt-0.5">
                    Unterzeichnet {new Date(rec.signedAt).toLocaleDateString("de-DE")}
                  </p>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

LeistungsnachweisList.displayName = "LeistungsnachweisList";

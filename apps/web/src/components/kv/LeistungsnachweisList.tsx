"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { listServiceRecords } from "@/lib/api/kv";
import type { Leistungsnachweis, LeistungsnachweisStatus } from "@/lib/api/kv";
import { useRouter } from "next/navigation";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { LnStatusBadge } from "./LnStatusBadge";

const STATUS_FILTERS: Array<{
  value: LeistungsnachweisStatus | "all";
  label: string;
}> = [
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
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 pb-20">
      <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 z-10">
        <h1 className="text-h2 font-bold text-gray-900 dark:text-gray-50 mb-3">
          Leistungsnachweise
        </h1>

        {/* Date filters */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <OraiDatePicker
            label="Von"
            value={dateFrom ? new Date(dateFrom) : null}
            onChange={(date) => setDateFrom(date ? date.toISOString().split("T")[0]! : "")}
            placeholder="TT.MM.JJJJJ"
          />
          <OraiDatePicker
            label="Bis"
            value={dateTo ? new Date(dateTo) : null}
            onChange={(date) => setDateTo(date ? date.toISOString().split("T")[0]! : "")}
            placeholder="TT.MM.JJJJJ"
          />
        </div>

        {/* Status filter tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {STATUS_FILTERS.map((f) => (
            <button
              type="button"
              key={f.value}
              onClick={() => setStatusFilter(f.value as LeistungsnachweisStatus | "all")}
              className={`shrink-0 px-3 py-1.5 text-xs font-medium rounded-full transition-colors border ${
                statusFilter === f.value
                  ? "bg-brand-mist text-brand-ink border-brand-ink"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-transparent"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-3">
        <p className="text-caption text-gray-500 dark:text-gray-400">{records.length} Einträge</p>

        {loading ? (
          <div className="text-center py-12 text-body text-gray-500 dark:text-gray-400">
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
            <p className="text-body text-gray-500 dark:text-gray-400">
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
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-50">
                    {new Date(rec.serviceDate).toLocaleDateString("de-DE")}
                  </p>
                  <LnStatusBadge status={rec.status} size="sm" />
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-gray-500 dark:text-gray-400">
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

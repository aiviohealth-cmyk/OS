"use client";

import { reportingV2Client } from "@/lib/api/reporting";
import { useEffect, useState } from "react";

interface AnnualTarget {
  tenantId: string;
  year: number;
  targetCents: number;
}

interface AnnualTargetInputProps {
  tenantId: string;
  year: number;
  onSuccess?: () => void;
}

export function AnnualTargetInput({ tenantId, year, onSuccess }: AnnualTargetInputProps) {
  const [target, setTarget] = useState<number | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    reportingV2Client
      .getAnnualTarget(tenantId, year)
      .then((data) => {
        if (!cancelled) {
          setTarget(data?.targetCents || null);
          setInputValue(data?.targetCents ? (data.targetCents / 100).toString() : "");
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsLoading(false);
          setError("Ziel konnte nicht geladen werden");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [tenantId, year]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);
    setSuccess(false);

    const targetCents = Math.round(Number.parseFloat(inputValue) * 100);

    try {
      await reportingV2Client.saveAnnualTarget(tenantId, year, targetCents);
      setTarget(targetCents);
      setSuccess(true);
      onSuccess?.();
      setTimeout(() => setSuccess(false), 3000);
    } catch {
      setError("Ziel konnte nicht gespeichert werden");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <div className="animate-pulse h-20 bg-slate-100 dark:bg-slate-800 rounded-xl" />;
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label
          htmlFor="annual-target"
          className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
        >
          Jahresziel {year} (Umsatzziel)
        </label>
        <div className="relative">
          <input
            id="annual-target"
            type="number"
            step="0.01"
            min="0"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            className="w-full px-4 py-2 pr-12 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="0.00"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
            EUR
          </span>
        </div>
        {target && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Aktuell gespeichert:{" "}
            {new Intl.NumberFormat("de-DE", {
              style: "currency",
              currency: "EUR",
            }).format(target / 100)}
          </p>
        )}
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      {success && (
        <p className="text-sm text-green-600 dark:text-green-400">Ziel erfolgreich gespeichert!</p>
      )}

      <button
        type="submit"
        disabled={isSaving || !inputValue}
        className="w-full px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
      >
        {isSaving ? "Speichere..." : "Ziel speichern"}
      </button>
    </form>
  );
}

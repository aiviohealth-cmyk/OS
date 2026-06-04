"use client";

import { apiClient } from "@/lib/api/client";
import type React from "react";
import { useEffect, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ReassessmentBadge } from "@/components/pflegedoku/ReassessmentBadge";
import {
  AlertTriangle,
  CheckCircle,
  Loader2,
  ArrowUp,
  ArrowDown,
} from "@/components/icons/lucide-compat";

const EMPTY_CARD_STYLE: React.CSSProperties = {
  border: "1.5px dashed #d4d4d4",
  backgroundImage:
    "repeating-linear-gradient(-45deg, transparent, transparent 8px, rgba(0,0,0,0.015) 8px, rgba(0,0,0,0.015) 9px)",
};

interface CaregiverKPIs {
  role: "caregiver";
  touren: { total: number; completed: number; pending: number };
  zeitkonto: {
    plannedMinutes: number;
    workedMinutes: number;
    deltaMinutes: number;
  };
  dokuLuecken: { count: number; label: string };
  patients?: Array<{ id: string; name: string }>;
}

function fmtMinutes(min: number): string {
  const sign = min < 0 ? "-" : "+";
  const abs = Math.abs(min);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${sign}${h}h ${m.toString().padStart(2, "0")}min`;
}

export function PflegekraftDashboard() {
  const [kpis, setKpis] = useState<CaregiverKPIs | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get<CaregiverKPIs>("/api/v1/dashboards/care/kpis")
      .then(setKpis)
      .catch(() => setKpis(null))
      .finally(() => setLoading(false));
  }, []);

  const zeitkontoData = kpis
    ? [
        { name: "Gearbeitet", value: kpis.zeitkonto.workedMinutes, color: "var(--brand-ink)" },
        {
          name: "Übrig",
          value: Math.max(0, kpis.zeitkonto.plannedMinutes - kpis.zeitkonto.workedMinutes),
          color: "var(--gray-300)",
        },
      ]
    : [];

  const plannedHours = Math.floor((kpis?.zeitkonto.plannedMinutes ?? 0) / 60);
  const workedHours = Math.floor((kpis?.zeitkonto.workedMinutes ?? 0) / 60);
  const deltaMinutes = kpis?.zeitkonto.deltaMinutes ?? 0;

  return (
    <div className="min-h-screen bg-brand-mist dark:bg-gray-950">
      {loading && (
        <div className="flex items-center justify-center h-16 bg-brand-mist dark:bg-gray-950 border-b border-gray-200 dark:border-gray-700">
          <Loader2 className="w-5 h-5 animate-spin text-brand-ink" />
          <span className="ml-2 text-sm" style={{ color: "#767676" }}>
            Laden…
          </span>
        </div>
      )}
      <div className="sticky top-0 z-20 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-50">Mein Dashboard</h1>
          {kpis?.patients?.map((patient) => (
            <ReassessmentBadge key={patient.id} patientId={patient.id} />
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
        </div>
      ) : (
        <div className="p-4 sm:p-6 space-y-6">
          {/* KPI Cards Row - Touren Woche */}
          <div className="grid grid-cols-3 gap-4">
            {[
              {
                label: "Touren Woche",
                value: kpis?.touren.total ?? 0,
                sub: "Gesamte Touren",
                hint: "Keine Touren für heute geplant",
              },
              {
                label: "Abgeschlossen",
                value: kpis?.touren.completed ?? 0,
                sub: "Erledigte Touren",
                hint: "Noch keine Touren abgeschlossen",
              },
              {
                label: "Ausstehend",
                value: kpis?.touren.pending ?? 0,
                sub: "Noch zu erledigen",
                hint: "Alle Touren abgeschlossen",
              },
            ].map((item) => {
              const isEmpty = item.value === 0;
              return (
                <div
                  key={item.label}
                  className={`rounded-lg p-5 shadow-sm ${isEmpty ? "" : "bg-white border border-gray-200"}`}
                  style={isEmpty ? EMPTY_CARD_STYLE : undefined}
                >
                  <p className="text-[11px] font-medium text-gray-500 uppercase tracking-wide">
                    {item.label}
                  </p>
                  <p
                    className="text-[32px] font-bold mt-1.5 mb-0.5"
                    style={isEmpty ? { color: "#d4d4d4" } : { color: "var(--brand-ink, #1e293b)" }}
                  >
                    {isEmpty ? "—" : item.value}
                  </p>
                  {isEmpty ? (
                    <p className="text-[11px]" style={{ color: "#a3a3a3" }}>
                      {item.hint}
                    </p>
                  ) : (
                    <p className="text-xs" style={{ color: "#767676" }}>
                      {item.sub}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Zeitkonto Card */}
          <div className="bg-white border border-gray-200 rounded-lg p-5 shadow-sm">
            <p className="text-xs font-semibold text-brand-ink mb-3">Zeitkonto</p>
            <div className="flex justify-between text-sm py-1">
              <span style={{ color: "#767676" }}>Soll</span>
              <span className="font-medium">{plannedHours}h</span>
            </div>
            <div className="flex justify-between text-sm py-1">
              <span style={{ color: "#767676" }}>Ist</span>
              <span className="font-medium">{workedHours}h</span>
            </div>
            <div className="flex justify-between text-sm py-1">
              <span style={{ color: "#767676" }}>Delta</span>
              <span
                className={`font-semibold flex items-center gap-1 ${deltaMinutes >= 0 ? "text-emerald-500" : "text-red-500"}`}
              >
                {deltaMinutes >= 0 ? (
                  <ArrowUp className="w-4 h-4" />
                ) : (
                  <ArrowDown className="w-4 h-4" />
                )}
                {fmtMinutes(deltaMinutes)}
              </span>
            </div>
          </div>

          {/* Doku-Lücken Alert */}
          {(kpis?.dokuLuecken.count ?? 0) > 0 && (
            <div className="bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="text-amber-500 w-6 h-6 shrink-0" aria-hidden />
                <div>
                  <p className="font-semibold text-amber-800 dark:text-amber-200">
                    {kpis?.dokuLuecken.count} Dokumentationslücken
                  </p>
                  <p className="text-sm text-amber-700 dark:text-amber-300 mt-0.5">
                    {kpis?.dokuLuecken.label}
                  </p>
                </div>
              </div>
            </div>
          )}

          {(kpis?.dokuLuecken.count ?? 0) === 0 && (
            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="text-green-500 w-6 h-6" aria-hidden />
                <p className="font-semibold text-green-800 dark:text-green-200">
                  Dokumentation vollständig
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

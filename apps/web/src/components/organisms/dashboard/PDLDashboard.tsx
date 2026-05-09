"use client";

import { useEffect, useState } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { apiClient } from "@/lib/api/client";

interface PDLKPIs {
  role: "coordinator";
  tourStatus: {
    total: number;
    completed: number;
    inProgress: number;
    missed: number;
    ampel: "green" | "yellow" | "red";
  };
  dokuPercent: number;
  offeneLNW: number;
  lnwStatus: { ausstehend: number; eingereicht: number; abgelehnt: number };
  verordnungen: { ablaufendIn30Tagen: number; zuErneuern: number };
  verordnungenJeKasse: Array<{ kasseId: string; kasseName: string; count: number }>;
  paragraph37: { faellig: number; geplant: number };
}

const AMPEL = {
  green: {
    bg: "bg-green-100 dark:bg-green-950",
    border: "border-green-400",
    dot: "bg-green-500",
    label: "Alles läuft",
  },
  yellow: {
    bg: "bg-yellow-100 dark:bg-yellow-950",
    border: "border-yellow-400",
    dot: "bg-yellow-500",
    label: "Im Gange",
  },
  red: {
    bg: "bg-red-100 dark:bg-red-950",
    border: "border-red-400",
    dot: "bg-red-500",
    label: "Verspätungen",
  },
} as const;

function kasseBadgeColor(count: number) {
  if (count > 5) return "bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300";
  if (count > 1) return "bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300";
  return "bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300";
}

export function PDLDashboard() {
  const [kpis, setKpis] = useState<PDLKPIs | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"ist" | "plan">("ist");

  useEffect(() => {
    apiClient
      .get<PDLKPIs>("/api/v1/dashboards/care/kpis")
      .then(setKpis)
      .catch(() => setKpis(null))
      .finally(() => setLoading(false));
  }, []);

  const dokuData = kpis
    ? [
        { name: "Dokumentiert", value: kpis.dokuPercent, color: "#3b82f6" },
        { name: "Fehlend", value: 100 - kpis.dokuPercent, color: "#e2e8f0" },
      ]
    : [];

  const ampel = kpis ? AMPEL[kpis.tourStatus.ampel] : AMPEL.green;
  const lnw = kpis?.lnwStatus ?? { ausstehend: 0, eingereicht: 0, abgelehnt: 0 };
  const lnwTotal = lnw.ausstehend + lnw.eingereicht + lnw.abgelehnt;
  const p37 = kpis?.paragraph37 ?? { faellig: 0, geplant: 0 };
  const p37Offen = p37.faellig + p37.geplant;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">PDL-Cockpit</h1>
      </div>

      {/* WF-1: Tab navigation */}
      <div
        role="tablist"
        aria-label="Ansicht wechseln"
        className="sticky top-[57px] z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex"
      >
        {(["ist", "plan"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={activeTab === tab}
            aria-controls={`tabpanel-${tab}`}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-2.5 text-sm font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              activeTab === tab
                ? "border-b-2 border-blue-600 text-blue-600 dark:text-blue-400"
                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            {tab === "ist" ? "IST" : "PLAN"}
            {tab === "ist" && lnw.abgelehnt > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center w-4 h-4 text-[10px] font-bold bg-red-500 text-white rounded-full">
                {lnw.abgelehnt}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <p className="text-slate-400">Laden…</p>
        </div>
      ) : (
        <>
          {/* IST Tab Panel */}
          <div
            id="tabpanel-ist"
            role="tabpanel"
            aria-labelledby="tab-ist"
            hidden={activeTab !== "ist"}
            className="p-4 sm:p-6 space-y-4"
          >
            {/* Tour-Ampel */}
            <div className={`rounded-xl border p-4 ${ampel.bg} ${ampel.border}`}>
              <div className="flex items-center gap-2 mb-3">
                <div className={`w-3 h-3 rounded-full ${ampel.dot}`} />
                <span className="font-semibold text-slate-900 dark:text-slate-50">
                  Tourstatus heute — {ampel.label}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  {
                    label: "Gesamt",
                    value: kpis?.tourStatus.total ?? 0,
                    color: "text-slate-700 dark:text-slate-300",
                  },
                  {
                    label: "Fertig",
                    value: kpis?.tourStatus.completed ?? 0,
                    color: "text-green-700 dark:text-green-300",
                  },
                  {
                    label: "Aktiv",
                    value: kpis?.tourStatus.inProgress ?? 0,
                    color: "text-blue-700 dark:text-blue-300",
                  },
                  {
                    label: "Verspätet",
                    value: kpis?.tourStatus.missed ?? 0,
                    color: "text-red-700 dark:text-red-300",
                  },
                ].map((item) => (
                  <div key={item.label} className="bg-white/60 dark:bg-slate-900/60 rounded-lg p-2">
                    <p className={`text-xl font-bold ${item.color}`}>{item.value}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Doku-Quote + WF-2: LNW-Status-Breakdown */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
                <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                  Doku-Quote
                </h2>
                <div className="flex items-center gap-3">
                  <div className="w-20 h-20 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dokuData}
                          cx="50%"
                          cy="50%"
                          innerRadius={24}
                          outerRadius={38}
                          dataKey="value"
                          strokeWidth={0}
                        >
                          {dokuData.map((e) => (
                            <Cell key={e.color} fill={e.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="text-3xl font-bold text-slate-900 dark:text-slate-50">
                    {kpis?.dokuPercent ?? 0}%
                  </p>
                </div>
              </div>

              {/* WF-2: LNW 3-column breakdown */}
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
                <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                  LNW-Status
                </h2>
                <div className="grid grid-cols-3 gap-1 text-center mb-2">
                  <div>
                    <p className="text-lg font-bold text-amber-600">{lnw.ausstehend}</p>
                    <p className="text-[10px] text-slate-500 leading-tight">Ausstehend</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-blue-600">{lnw.eingereicht}</p>
                    <p className="text-[10px] text-slate-500 leading-tight">Eingereicht</p>
                  </div>
                  <div>
                    <p className="text-lg font-bold text-red-600">{lnw.abgelehnt}</p>
                    <p className="text-[10px] text-slate-500 leading-tight">Abgelehnt</p>
                  </div>
                </div>
                {lnwTotal > 0 && (
                  <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
                    <div
                      className="bg-amber-400 h-full"
                      style={{ width: `${(lnw.ausstehend / lnwTotal) * 100}%` }}
                    />
                    <div
                      className="bg-blue-400 h-full"
                      style={{ width: `${(lnw.eingereicht / lnwTotal) * 100}%` }}
                    />
                    <div
                      className="bg-red-400 h-full"
                      style={{ width: `${(lnw.abgelehnt / lnwTotal) * 100}%` }}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Verordnungen summary */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                Verordnungen
              </h2>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-400">Ablaufend in 30 Tagen</span>
                  <span className="font-semibold text-amber-600">
                    {kpis?.verordnungen.ablaufendIn30Tagen ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600 dark:text-slate-400">
                    Nachfassen erforderlich
                  </span>
                  <span className="font-semibold text-red-600">
                    {kpis?.verordnungen.zuErneuern ?? 0}
                  </span>
                </div>
              </div>
            </div>

            {/* WF-3: Verordnungs-Nachfassungen je Kasse */}
            {(kpis?.verordnungenJeKasse?.length ?? 0) > 0 && (
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
                <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                  Verordnungs-Nachfassungen je Kasse
                </h2>
                <ul className="space-y-2">
                  {kpis!.verordnungenJeKasse.map((kasse) => (
                    <li key={kasse.kasseId} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0">
                          {kasse.kasseName.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-sm text-slate-700 dark:text-slate-300 truncate">
                          {kasse.kasseName}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${kasseBadgeColor(kasse.count)}`}
                      >
                        {kasse.count}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* WF-4: §37.3 Detailkarte — always visible */}
            <div
              className={`rounded-xl border p-4 ${p37.faellig > 0 ? "bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800" : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"}`}
            >
              <div className="flex items-center gap-2 mb-3">
                {p37.faellig > 0 && (
                  <span className="text-amber-500 shrink-0" aria-hidden>
                    ⚠
                  </span>
                )}
                <h2
                  className={`text-sm font-semibold ${p37.faellig > 0 ? "text-amber-800 dark:text-amber-200" : "text-slate-700 dark:text-slate-300"}`}
                >
                  §37.3 Beratungsbesuche
                </h2>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  {
                    label: "Fällig",
                    value: p37.faellig,
                    color: p37.faellig > 0 ? "text-red-600" : "text-slate-500",
                  },
                  { label: "Geplant", value: p37.geplant, color: "text-blue-600" },
                  {
                    label: "Gesamt offen",
                    value: p37Offen,
                    color: "text-slate-700 dark:text-slate-300",
                  },
                ].map((pill) => (
                  <div key={pill.label} className="bg-white/70 dark:bg-slate-900/70 rounded-lg p-2">
                    <p className={`text-xl font-bold ${pill.color}`}>{pill.value}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">{pill.label}</p>
                  </div>
                ))}
              </div>
              {p37.faellig > 0 && (
                <p className="text-xs text-amber-700 dark:text-amber-300 mt-3">
                  Beratungsbesuche müssen koordiniert werden
                </p>
              )}
            </div>
          </div>

          {/* PLAN Tab Panel */}
          <div
            id="tabpanel-plan"
            role="tabpanel"
            aria-labelledby="tab-plan"
            hidden={activeTab !== "plan"}
            className="p-4 sm:p-6"
          >
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 text-center">
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                Planwerte werden in einer späteren Version verknüpft.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

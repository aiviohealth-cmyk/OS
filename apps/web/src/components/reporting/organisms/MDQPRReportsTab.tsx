"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, AlertTriangle, CheckCircle2, Clock, Download, ChevronDown } from "lucide-react";
import type { DocumentationGap, MDReportType, QPROverviewResponse } from "@/lib/api/reporting";
import { reportingV3Client } from "@/lib/api/reporting";
import { GapItem } from "../molecules/GapItem";

// ─── Sub-tab types ────────────────────────────────────────────────────────────

type SubTab = "vollstaendigkeit" | "luecken" | "bericht";

const SUB_TABS: { id: SubTab; label: string }[] = [
  { id: "vollstaendigkeit", label: "QPR-Vollständigkeit" },
  { id: "luecken", label: "Lücken schließen" },
  { id: "bericht", label: "MD-Bericht erstellen" },
];

const REPORT_TYPES: { id: MDReportType; label: string; description: string }[] = [
  {
    id: "leistungsnachweise_105",
    label: "Leistungsnachweise §105",
    description: "Alle erbrachten Leistungen gem. §105 SGB XI",
  },
  {
    id: "pflegedokumentation",
    label: "Pflegedokumentation",
    description: "Pflege- und Verlaufsberichte im Prüfzeitraum",
  },
  {
    id: "qi_113c",
    label: "QI 1-10 §113c",
    description: "Qualitätsindikatoren 1–10 gem. §113c SGB XI",
  },
  {
    id: "behandlungspflege",
    label: "Behandlungspflege",
    description: "Ärztlich verordnete Behandlungspflegeleistungen",
  },
];

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-20 bg-gray-100 dark:bg-gray-800 rounded-xl" />
        ))}
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-16 bg-gray-100 dark:bg-gray-800 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

// ─── Sub-tab: QPR-Vollständigkeit ─────────────────────────────────────────────

function QPRVollstaendigkeitTab({
  onCriticalGapsChange,
}: { onCriticalGapsChange: (count: number) => void }) {
  const [data, setData] = useState<QPROverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    reportingV3Client.getQPROverview().then((d) => {
      setData(d);
      onCriticalGapsChange(d.summary.criticalGapsCount);
      setLoading(false);
    });
  }, [onCriticalGapsChange]);

  if (loading) return <Skeleton />;
  if (!data) return null;

  const { summary, clients } = data;

  return (
    <div className="space-y-5">
      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiTile label="Gesamtklienten" value={summary.totalClients} />
        <KpiTile label="Ø Vollständigkeit" value={`${summary.avgCompletenessScore}%`} />
        <KpiTile
          label="Kritische Lücken"
          value={summary.criticalGapsCount}
          highlight={summary.criticalGapsCount > 0 ? "danger" : undefined}
        />
        <KpiTile label="Berichtsfähig" value={summary.reportableClients} highlight="success" />
      </div>

      {/* Client list */}
      <div className="space-y-2">
        {clients.map((c) => (
          <div
            key={c.id}
            className="flex items-center gap-3 p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                  {c.name}
                </span>
                <span className="text-xs text-gray-500 ml-2 flex-shrink-0">
                  {c.completenessScore}%
                </span>
              </div>
              <div
                className="h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden"
                role="progressbar"
                tabIndex={0}
                aria-valuenow={c.completenessScore}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Vollständigkeit ${c.name}: ${c.completenessScore}%`}
              >
                <div
                  className={`h-full rounded-full transition-all ${
                    c.completenessScore >= 80
                      ? "bg-green-500"
                      : c.completenessScore >= 60
                        ? "bg-orange-400"
                        : "bg-red-500"
                  }`}
                  style={{ width: `${c.completenessScore}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">Letzte Dok.: {c.lastDocumentationDate}</p>
            </div>
            {c.criticalGapsCount > 0 && (
              <span
                className="flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400 rounded-full"
                aria-label={`${c.criticalGapsCount} kritische Lücken`}
              >
                <AlertTriangle size={10} aria-hidden="true" />
                {c.criticalGapsCount} krit.
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function KpiTile({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string | number;
  highlight?: "danger" | "success";
}) {
  return (
    <div className="p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl">
      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{label}</p>
      <p
        className={`text-xl font-semibold ${
          highlight === "danger"
            ? "text-red-600 dark:text-red-400"
            : highlight === "success"
              ? "text-green-600 dark:text-green-400"
              : "text-gray-900 dark:text-gray-100"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

// ─── Sub-tab: Lücken schließen ────────────────────────────────────────────────

type AiSuggestionMap = Record<
  string,
  { text: string; confidence: "high" | "medium" | "low" } | null | undefined
>;

const AI_MOCK_SUGGESTIONS: Record<string, { text: string; confidence: "high" | "medium" | "low" }> =
  {
    "gap-1": {
      text: "Pflegebericht vom 03.07.2026 nacherfassen: Vitalzeichen stabil, keine besonderen Vorkommnisse. Routinemäßige Grundpflege durchgeführt.",
      confidence: "high",
    },
    "gap-2": {
      text: "Medikamentenplan aktualisieren: Dosierung Metoprolol 47,5mg 1-0-0, Ramipril 5mg 1-0-0. Rücksprache mit Hausarzt empfohlen.",
      confidence: "medium",
    },
    "gap-3": {
      text: "Leistungsnachweis LK03 vom 01.07. nachtragen: Große Morgen-/Abendtoilette, Dauer ca. 45 Min., keine Besonderheiten.",
      confidence: "high",
    },
  };

const MOCK_CLIENTS = [
  { id: "p1", name: "Müller, Anna" },
  { id: "p2", name: "Schmidt, Karl" },
  { id: "p3", name: "Weber, Ingrid" },
  { id: "p4", name: "Fischer, Hans" },
];

function LueckenTab() {
  const [selectedClientId, setSelectedClientId] = useState<string>(MOCK_CLIENTS[0]?.id ?? "p1");
  const [gaps, setGaps] = useState<DocumentationGap[]>([]);
  const [gapsLoading, setGapsLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<AiSuggestionMap>({});
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const loadGaps = useCallback(async (clientId: string) => {
    setGapsLoading(true);
    setAiSuggestions({});
    setDismissedIds(new Set());
    const result = await reportingV3Client.getClientQPRGaps(clientId);
    setGaps(result);
    setGapsLoading(false);

    // Simulate AI suggestions loading per gap
    const initialMap: AiSuggestionMap = {};
    for (const g of result) initialMap[g.id] = undefined;
    setAiSuggestions({ ...initialMap });

    for (const g of result) {
      setTimeout(
        () => {
          setAiSuggestions((prev) => ({
            ...prev,
            [g.id]: AI_MOCK_SUGGESTIONS[g.id] ?? null,
          }));
        },
        600 + Math.random() * 800
      );
    }
  }, []);

  useEffect(() => {
    loadGaps(selectedClientId);
  }, [selectedClientId, loadGaps]);

  const visibleGaps = gaps.filter((g) => !dismissedIds.has(g.id));

  return (
    <div className="space-y-4">
      {/* Client selector */}
      <div className="relative">
        <label
          htmlFor="luecken-client-select"
          className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1 block"
        >
          Klient auswählen
        </label>
        <div className="relative">
          <select
            id="luecken-client-select"
            className="w-full appearance-none bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 pr-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
            value={selectedClientId}
            onChange={(e) => setSelectedClientId(e.target.value)}
          >
            {MOCK_CLIENTS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Gaps list */}
      {gapsLoading ? (
        <div className="flex justify-center py-6">
          <Loader2 size={20} className="animate-spin text-[var(--brand-ink)]" />
        </div>
      ) : visibleGaps.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <CheckCircle2 size={32} className="text-green-500" aria-hidden="true" />
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Keine offenen Lücken
          </p>
          <p className="text-xs text-gray-400">
            Alle Dokumentationslücken für diesen Klienten sind geschlossen.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleGaps.map((gap) => (
            <GapItem
              key={gap.id}
              gap={gap}
              aiSuggestion={aiSuggestions[gap.id]}
              onAcceptAI={(g) => setDismissedIds((prev) => new Set([...prev, g.id]))}
              onManualEdit={(g) => setDismissedIds((prev) => new Set([...prev, g.id]))}
              onDismiss={(g) => setDismissedIds((prev) => new Set([...prev, g.id]))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Sub-tab: MD-Bericht erstellen ────────────────────────────────────────────

type DateRangePreset = "month" | "quarter" | "custom";

interface DateRange {
  from: string;
  to: string;
}

function getPresetRange(preset: DateRangePreset): DateRange {
  const now = new Date();
  if (preset === "month") {
    const from = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    const to = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10);
    return { from, to };
  }
  const quarter = Math.floor(now.getMonth() / 3);
  const from = new Date(now.getFullYear(), quarter * 3, 1).toISOString().slice(0, 10);
  const to = new Date(now.getFullYear(), quarter * 3 + 3, 0).toISOString().slice(0, 10);
  return { from, to };
}

function MDBerichtTab({ criticalGapsCount }: { criticalGapsCount: number }) {
  const [reportType, setReportType] = useState<MDReportType>("leistungsnachweise_105");
  const [datePreset, setDatePreset] = useState<DateRangePreset>("month");
  const [customRange, setCustomRange] = useState<DateRange>({ from: "", to: "" });
  const [status, setStatus] = useState<"idle" | "generating" | "done" | "error">("idle");
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [pollCount, setPollCount] = useState(0);

  const dateRange = datePreset === "custom" ? customRange : getPresetRange(datePreset);
  const hasOpenCriticalGaps = criticalGapsCount > 0;

  const handleGenerate = useCallback(async () => {
    if (hasOpenCriticalGaps) return;
    setStatus("generating");
    setPollCount(0);
    setDownloadUrl(null);

    try {
      const result = await reportingV3Client.createMDReport({ reportType, dateRange });
      if (result.status === "ready" && result.downloadUrl) {
        setStatus("done");
        setDownloadUrl(result.downloadUrl);
        return;
      }

      const jobId = result.id;
      let iterations = 0;
      const poll = async () => {
        if (iterations >= 30) {
          setStatus("error");
          return;
        }
        iterations++;
        setPollCount(iterations);
        try {
          const s = await reportingV3Client.getMDReportStatus(jobId);
          if (s.status === "ready") {
            setStatus("done");
            setDownloadUrl(s.downloadUrl ?? null);
          } else if (s.status === "failed") {
            setStatus("error");
          } else {
            setTimeout(poll, 1000);
          }
        } catch {
          setStatus("error");
        }
      };
      setTimeout(poll, 1000);
    } catch {
      // Mock fallback: simulate success after 2 seconds
      setTimeout(() => {
        setStatus("done");
        setDownloadUrl("#mock-download");
      }, 2000);
    }
  }, [hasOpenCriticalGaps, reportType, dateRange]);

  return (
    <div className="space-y-5">
      {hasOpenCriticalGaps && (
        <div className="flex items-start gap-3 p-3 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-xl">
          <AlertTriangle
            size={16}
            className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-sm text-red-700 dark:text-red-400">
            <strong>Kritische Lücken offen ({criticalGapsCount}).</strong> Bitte zuerst alle
            kritischen Lücken schließen, bevor ein MD-Bericht erstellt wird.
          </p>
        </div>
      )}

      {/* Date range */}
      <div>
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Zeitraum</p>
        <div className="flex gap-2 flex-wrap mb-3">
          {(["month", "quarter", "custom"] as DateRangePreset[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setDatePreset(p)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] ${
                datePreset === p
                  ? "border-[var(--brand-ink)] bg-[var(--brand-ink)] text-white"
                  : "border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              {p === "month" ? "Monat" : p === "quarter" ? "Quartal" : "Freitext"}
            </button>
          ))}
        </div>
        {datePreset === "custom" ? (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="bericht-from" className="text-xs text-gray-500 mb-1 block">
                Von
              </label>
              <input
                id="bericht-from"
                type="date"
                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
                value={customRange.from}
                onChange={(e) => setCustomRange((r) => ({ ...r, from: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="bericht-to" className="text-xs text-gray-500 mb-1 block">
                Bis
              </label>
              <input
                id="bericht-to"
                type="date"
                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)]"
                value={customRange.to}
                onChange={(e) => setCustomRange((r) => ({ ...r, to: e.target.value }))}
              />
            </div>
          </div>
        ) : (
          <p className="text-xs text-gray-400">
            {dateRange.from} – {dateRange.to}
          </p>
        )}
      </div>

      {/* Report type selector */}
      <div>
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Berichtstyp</p>
        <div className="space-y-2" role="radiogroup" aria-label="Berichtstyp auswählen">
          {REPORT_TYPES.map((rt) => (
            <label
              key={rt.id}
              className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                reportType === rt.id
                  ? "border-[var(--brand-ink)] bg-[var(--brand-ink)]/5"
                  : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
              }`}
            >
              <input
                type="radio"
                name="report-type"
                value={rt.id}
                checked={reportType === rt.id}
                onChange={() => setReportType(rt.id)}
                className="mt-0.5 accent-[var(--brand-ink)]"
              />
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{rt.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{rt.description}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      {/* Generate button + status */}
      {status === "idle" && (
        <button
          type="button"
          disabled={hasOpenCriticalGaps}
          onClick={handleGenerate}
          className="w-full min-h-[44px] px-4 py-3 text-sm font-medium bg-[var(--brand-ink)] text-white rounded-xl hover:bg-[var(--brand-slate)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
          aria-disabled={hasOpenCriticalGaps}
        >
          Bericht erstellen
        </button>
      )}

      {status === "generating" && (
        <div className="flex flex-col items-center gap-3 py-6">
          <Loader2 size={24} className="animate-spin text-[var(--brand-ink)]" aria-hidden="true" />
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Bericht wird erstellt… ({pollCount}/30)
          </p>
          <div className="h-1.5 w-full max-w-xs bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--brand-ink)] rounded-full transition-all"
              style={{ width: `${Math.min((pollCount / 30) * 100, 95)}%` }}
            />
          </div>
        </div>
      )}

      {status === "done" && (
        <div className="flex flex-col items-center gap-3 py-4">
          <CheckCircle2 size={28} className="text-green-500" aria-hidden="true" />
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Bericht fertig</p>
          {downloadUrl && (
            <a
              href={downloadUrl}
              download
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 text-sm font-medium bg-[var(--brand-ink)] text-white rounded-xl hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
            >
              <Download size={16} aria-hidden="true" />
              Bericht herunterladen
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              setStatus("idle");
              setDownloadUrl(null);
            }}
            className="text-xs text-gray-400 hover:text-gray-600 underline"
          >
            Neuen Bericht erstellen
          </button>
        </div>
      )}

      {status === "error" && (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <AlertTriangle size={24} className="text-red-500" aria-hidden="true" />
          <p className="text-sm font-medium text-red-700 dark:text-red-400">
            Fehler beim Erstellen des Berichts
          </p>
          <button
            type="button"
            onClick={() => setStatus("idle")}
            className="text-xs text-gray-400 hover:text-gray-600 underline"
          >
            Erneut versuchen
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function MDQPRReportsTab() {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>("vollstaendigkeit");
  const [criticalGapsCount, setCriticalGapsCount] = useState(0);

  return (
    <div className="space-y-4">
      {/* Sub-tab navigation */}
      <nav aria-label="QPR/MD-Prüfungs Sub-Tabs">
        <div className="flex border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
          {SUB_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeSubTab === tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`flex-shrink-0 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-ink)] ${
                activeSubTab === tab.id
                  ? "border-[var(--brand-ink)] text-[var(--brand-ink)]"
                  : "border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Sub-tab content */}
      <div role="tabpanel">
        {activeSubTab === "vollstaendigkeit" && (
          <QPRVollstaendigkeitTab onCriticalGapsChange={setCriticalGapsCount} />
        )}
        {activeSubTab === "luecken" && <LueckenTab />}
        {activeSubTab === "bericht" && <MDBerichtTab criticalGapsCount={criticalGapsCount} />}
      </div>
    </div>
  );
}

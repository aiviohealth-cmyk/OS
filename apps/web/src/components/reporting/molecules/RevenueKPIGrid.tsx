"use client";

import type { RevenueKPIResponse } from "@/lib/api/reporting";
import { MiniSparkline } from "@/components/reporting/atoms/MiniSparkline";

function fmtEur(n: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}

interface Props {
  data: RevenueKPIResponse;
  period: "month" | "year";
}

export function RevenueKPIGrid({ data, period }: Props) {
  if (period === "year") {
    const { year } = data;
    const progDelta = year.prognosisEur - year.jahresplanEur;
    const sparklineData = (start: number, base: number) =>
      Array.from({ length: 30 }, (_, i) => ({
        value: start + i * (Math.random() - 0.5) * 0.2 * base,
      }));
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard
          label="Jahresplan"
          value={fmtEur(year.jahresplanEur)}
          sparklineData={sparklineData(year.jahresplanEur * 0.8, year.jahresplanEur)}
        />
        <KpiCard
          label="Jahres-IST"
          value={fmtEur(year.jahresIstEur)}
          sub={`${Math.round((year.jahresIstEur / year.jahresplanEur) * 100)} % erreicht`}
          sparklineData={sparklineData(year.jahresIstEur * 0.8, year.jahresIstEur)}
        />
        <KpiCard
          label="Ø Monat IST"
          value={fmtEur(year.avgMonatIstEur)}
          sparklineData={sparklineData(year.avgMonatIstEur * 0.8, year.avgMonatIstEur)}
        />
        <KpiCard
          label="Prognose Jahresende"
          value={fmtEur(year.prognosisEur)}
          sub={`vs. Plan ${fmtEur(year.jahresplanEur)}`}
          deltaPositive={progDelta >= 0}
          sparklineData={sparklineData(year.prognosisEur * 0.8, year.prognosisEur)}
        />
      </div>
    );
  }

  const { month } = data;
  const deltaPositive = month.istEur >= month.planEur;
  const sparklineData = (start: number, base: number) =>
    Array.from({ length: 30 }, (_, i) => ({
      value: start + i * (Math.random() - 0.5) * 0.2 * base,
    }));
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KpiCard
        label="Plan Monat"
        value={fmtEur(month.planEur)}
        sparklineData={sparklineData(month.planEur * 0.8, month.planEur)}
      />
      <KpiCard
        label="IST Monat"
        value={fmtEur(month.istEur)}
        deltaPositive={deltaPositive}
        sub={`${deltaPositive ? "▲" : "▼"} ${fmtEur(Math.abs(month.istEur - month.planEur))}`}
        sparklineData={sparklineData(month.istEur * 0.8, month.istEur)}
      />
      <KpiCard
        label="Erreichungsgrad"
        value={`${month.erreichungsgrad.toFixed(1)} %`}
        deltaPositive={month.erreichungsgrad >= 100}
        index={2}
      />
      <KpiCard
        label="Jahres-IST"
        value={fmtEur(month.jahresIstEur)}
        sub={`Plan: ${fmtEur(data.year.jahresplanEur)}`}
        index={3}
        sparklineData={sparklineData(month.jahresIstEur * 0.8, month.jahresIstEur)}
      />
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string;
  sub?: string;
  deltaPositive?: boolean;
  index?: number;
  sparklineData?: { value: number }[];
}

function KpiCard({ label, value, sub, deltaPositive, index = 0, sparklineData }: KpiCardProps) {
  const subColor =
    deltaPositive === true
      ? "text-green-600 dark:text-green-400"
      : deltaPositive === false
        ? "text-red-500 dark:text-red-400"
        : "text-gray-400";

  return (
    <div
      className="kpi-card-stagger bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5 shadow-sm min-h-[100px]"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-[0.04em] font-medium">
        {label}
      </p>
      <p className="text-[32px] font-bold text-[var(--brand-ink)] dark:text-gray-50 leading-tight mt-1">
        {value}
      </p>
      {sub && <p className={`text-xs mt-1 font-medium ${subColor}`}>{sub}</p>}
      {sparklineData && (
        <div className="h-8 mt-2">
          <MiniSparkline data={sparklineData} />
        </div>
      )}
    </div>
  );
}

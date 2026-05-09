"use client";

import type { RevenueKPIResponse } from "@/lib/api/reporting";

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
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <KpiCard label="Jahresplan" value={fmtEur(year.jahresplanEur)} />
        <KpiCard
          label="Jahres-IST"
          value={fmtEur(year.jahresIstEur)}
          sub={`${Math.round((year.jahresIstEur / year.jahresplanEur) * 100)} % erreicht`}
        />
        <KpiCard label="Ø Monat IST" value={fmtEur(year.avgMonatIstEur)} />
        <KpiCard
          label="Prognose Jahresende"
          value={fmtEur(year.prognosisEur)}
          sub={`vs. Plan ${fmtEur(year.jahresplanEur)}`}
          deltaPositive={progDelta >= 0}
        />
      </div>
    );
  }

  const { month } = data;
  const deltaPositive = month.istEur >= month.planEur;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <KpiCard label="Plan Monat" value={fmtEur(month.planEur)} />
      <KpiCard
        label="IST Monat"
        value={fmtEur(month.istEur)}
        deltaPositive={deltaPositive}
        sub={`${deltaPositive ? "▲" : "▼"} ${fmtEur(Math.abs(month.istEur - month.planEur))}`}
      />
      <KpiCard
        label="Erreichungsgrad"
        value={`${month.erreichungsgrad.toFixed(1)} %`}
        deltaPositive={month.erreichungsgrad >= 100}
      />
      <KpiCard
        label="Jahres-IST"
        value={fmtEur(month.jahresIstEur)}
        sub={`Plan: ${fmtEur(data.year.jahresplanEur)}`}
      />
    </div>
  );
}

interface KpiCardProps {
  label: string;
  value: string;
  sub?: string;
  deltaPositive?: boolean;
}

function KpiCard({ label, value, sub, deltaPositive }: KpiCardProps) {
  const subColor =
    deltaPositive === true
      ? "text-green-600 dark:text-green-400"
      : deltaPositive === false
        ? "text-red-500 dark:text-red-400"
        : "text-slate-400";

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 min-h-[88px]">
      <p className="text-xs text-slate-500 dark:text-slate-400 mb-1 uppercase tracking-wide font-medium">
        {label}
      </p>
      <p className="text-lg font-bold text-slate-900 dark:text-slate-50 leading-tight">
        {value}
      </p>
      {sub && <p className={`text-xs mt-1 font-medium ${subColor}`}>{sub}</p>}
    </div>
  );
}

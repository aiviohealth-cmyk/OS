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
        <KpiCard index={0} label="Jahresplan" value={fmtEur(year.jahresplanEur)} />
        <KpiCard
          index={1}
          label="Jahres-IST"
          value={fmtEur(year.jahresIstEur)}
          sub={`${Math.round((year.jahresIstEur / year.jahresplanEur) * 100)} % erreicht`}
        />
        <KpiCard index={2} label="Ø Monat IST" value={fmtEur(year.avgMonatIstEur)} />
        <KpiCard
          index={3}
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
      <KpiCard index={0} label="Plan Monat" value={fmtEur(month.planEur)} />
      <KpiCard
        index={1}
        label="IST Monat"
        value={fmtEur(month.istEur)}
        deltaPositive={deltaPositive}
        sub={`${deltaPositive ? "▲" : "▼"} ${fmtEur(Math.abs(month.istEur - month.planEur))}`}
      />
      <KpiCard
        index={2}
        label="Erreichungsgrad"
        value={`${month.erreichungsgrad.toFixed(1)} %`}
        deltaPositive={month.erreichungsgrad >= 100}
      />
      <KpiCard
        index={3}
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
  index?: number;
}

function KpiCard({ label, value, sub, deltaPositive, index = 0 }: KpiCardProps) {
  const subColor =
    deltaPositive === true
      ? "text-green-600 dark:text-green-400"
      : deltaPositive === false
        ? "text-red-500 dark:text-red-400"
        : "text-gray-400";

  return (
    <div
      className="kpi-card-stagger bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-5 shadow-sm min-h-[100px]"
      style={{ animationDelay: `${Math.min(index, 7) * 40}ms` }}
    >
      <p className="text-[11px] text-gray-500 dark:text-gray-400 uppercase tracking-[0.04em] font-medium">
        {label}
      </p>
      <p className="text-[28px] font-bold text-gray-900 dark:text-gray-50 leading-tight mt-1">
        {value}
      </p>
      {sub && <p className={`text-xs mt-1 font-medium ${subColor}`}>{sub}</p>}
    </div>
  );
}

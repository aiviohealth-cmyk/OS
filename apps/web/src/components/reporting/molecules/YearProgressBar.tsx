"use client";

interface Props {
  istEur: number;
  planEur: number;
}

function fmtEur(n: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function YearProgressBar({ istEur, planEur }: Props) {
  const pct =
    planEur > 0 ? Math.min(100, Math.round((istEur / planEur) * 100)) : 0;
  const barColor =
    pct >= 100 ? "bg-green-500" : pct >= 80 ? "bg-blue-500" : "bg-amber-500";

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Jahreszielerreichung
        </span>
        <span className="text-sm font-bold text-slate-900 dark:text-slate-50">
          {pct} %
        </span>
      </div>
      <div className="w-full h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
        {/* biome-ignore lint/a11y/useFocusableInteractive: progressbar is a non-interactive ARIA role */}
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
      <div className="flex justify-between mt-2 text-xs text-slate-400">
        <span>{fmtEur(istEur)} IST</span>
        <span>{fmtEur(planEur)} Plan</span>
      </div>
    </div>
  );
}

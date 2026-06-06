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
  const pct = planEur > 0 ? Math.min(100, Math.round((istEur / planEur) * 100)) : 0;
  const barColor =
    pct >= 100
      ? "bg-[var(--color-success)]"
      : pct >= 80
        ? "bg-[var(--brand-ink)]"
        : "bg-[var(--color-warning)]";

  return (
    <div className="bg-white dark:bg-gray-800 rounded-[8px] border border-[var(--gray-200)] dark:border-gray-700 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
          Jahreszielerreichung
        </span>
        <span className="text-sm font-bold text-gray-900 dark:text-gray-50">{pct} %</span>
      </div>
      <div className="w-full h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          tabIndex={0}
        />
      </div>
      <div className="flex justify-between mt-2 text-xs text-gray-400">
        <span>{fmtEur(istEur)} IST</span>
        <span>{fmtEur(planEur)} Plan</span>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Reporting | Aivio Health",
};

export default function ReportingPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6">
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-6">
        Reporting
      </h1>

      <div className="space-y-3 max-w-md">
        <Link
          href="/reporting/umsatzvorschau"
          className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors"
        >
          <div>
            <div className="font-semibold text-slate-800 dark:text-slate-200">
              Umsatzvorschau
            </div>
            <div className="text-sm text-slate-400">
              Ist/Soll/Forecast, Kostenträger, Offene Positionen
            </div>
          </div>
          <span className="text-slate-300 dark:text-slate-500">→</span>
        </Link>
      </div>
    </div>
  );
}

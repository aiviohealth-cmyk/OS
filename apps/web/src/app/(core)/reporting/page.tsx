<<<<<<< HEAD
"use client";

import { useState } from "react";
import { RevenueOverviewTab } from "@/components/reporting/organisms/RevenueOverviewTab";
import { MDQPRReportsTab } from "@/components/reporting/organisms/MDQPRReportsTab";

type Tab = "umsatz" | "mdqpr";

const TABS: { id: Tab; label: string }[] = [
  { id: "umsatz", label: "Umsatzvorschau" },
  { id: "mdqpr", label: "MD/QPR Reports" },
];

export default function ReportingPage() {
  const [activeTab, setActiveTab] = useState<Tab>("umsatz");

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 pt-6 pb-0">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Auswertungen</h1>

        {/* Tab bar */}
        <div className="flex gap-0 -mb-px">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="px-4 sm:px-6 py-6 max-w-5xl">
        {activeTab === "umsatz" && <RevenueOverviewTab />}
        {activeTab === "mdqpr" && <MDQPRReportsTab />}
=======
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Reporting | Aivio Health",
};

export default function ReportingPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-6">
      <h1 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Reporting</h1>

      <div className="space-y-3 max-w-md">
        <Link
          href="/reporting/umsatzvorschau"
          className="flex items-center justify-between p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors"
        >
          <div>
            <div className="font-semibold text-slate-800 dark:text-slate-200">Umsatzvorschau</div>
            <div className="text-sm text-slate-400">
              Ist/Soll/Forecast, Kostenträger, Offene Positionen
            </div>
          </div>
          <span className="text-slate-300 dark:text-slate-500">→</span>
        </Link>
>>>>>>> develop
      </div>
    </div>
  );
}

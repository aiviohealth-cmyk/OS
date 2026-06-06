"use client";

import { MDQPRReportsTab } from "@/components/reporting/organisms/MDQPRReportsTab";
import { RevenueOverviewTab } from "@/components/reporting/organisms/RevenueOverviewTab";
import { useState } from "react";

type Tab = "umsatz" | "mdqpr";

const TABS: { id: Tab; label: string }[] = [
  { id: "umsatz", label: "Umsatzvorschau" },
  { id: "mdqpr", label: "MD/QPR Reports" },
];

export default function ReportingPage() {
  const [activeTab, setActiveTab] = useState<Tab>("umsatz");

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 pt-6 pb-0">
        <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Auswertungen</h1>

        {/* Tab bar */}
        <div className="flex gap-0 -mb-px">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? "border-[var(--brand-ink)] text-[var(--brand-ink)] dark:border-[var(--brand-mist)] dark:text-[var(--brand-mist)]"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div key={activeTab} className="tab-content-enter px-4 sm:px-6 py-6 max-w-5xl">
        {activeTab === "umsatz" && <RevenueOverviewTab />}
        {activeTab === "mdqpr" && <MDQPRReportsTab />}
      </div>
    </div>
  );
}

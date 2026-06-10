"use client";

import { MDQPRReportsTab } from "@/components/reporting/organisms/MDQPRReportsTab";

export default function MDKPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 sm:px-6 pt-6 pb-0">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">MDK-Vorbereitung</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Bereiten Sie sich optimal auf die MDK-Begutachtung vor
        </p>
      </div>

      {/* Content */}
      <div className="px-4 sm:px-6 py-6 max-w-5xl">
        <MDQPRReportsTab />
      </div>
    </div>
  );
}

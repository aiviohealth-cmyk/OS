import type React from "react";

interface TourHeaderProps {
  date: Date;
  nurseName: string;
  completedCount: number;
  totalCount: number;
  isOffline?: boolean;
  syncStatus?: "idle" | "syncing" | "error";
}

export const TourHeader: React.FC<TourHeaderProps> = ({
  date,
  nurseName,
  completedCount,
  totalCount,
  isOffline = false,
  syncStatus = "idle",
}) => {
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 sm:px-6 py-4">
      {/* Date and nurse name */}
      <div className="mb-4">
        <h1 className="text-h2 font-semibold text-slate-900 dark:text-slate-50">
<<<<<<< HEAD
          {date.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}
=======
          {date.toLocaleDateString("de-DE", {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}
>>>>>>> develop
        </h1>
        <p className="text-body text-slate-500 dark:text-slate-400">{nurseName}</p>
      </div>

      {/* Progress bar and status */}
      <div className="flex items-center gap-3">
        <div className="flex-1">
          <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-success-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
        <span className="text-caption font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
          {completedCount}/{totalCount}
        </span>
      </div>

      {/* Offline/Sync status indicator */}
      {(isOffline || syncStatus !== "idle") && (
        <div className="mt-3 flex items-center gap-2">
          {isOffline && (
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-full">
              <span className="w-2 h-2 bg-slate-500 rounded-full" />
              <span className="text-caption text-slate-600 dark:text-slate-400">Offline</span>
            </div>
          )}
          {syncStatus === "syncing" && (
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary-100 dark:bg-primary-900 rounded-full">
              <svg
                className="w-3 h-3 text-primary-500 animate-spin"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              <span className="text-caption text-primary-600 dark:text-primary-400">
                Synchronisiert...
              </span>
            </div>
          )}
          {syncStatus === "error" && (
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-error-100 dark:bg-error-900 rounded-full">
              <span className="w-2 h-2 bg-error-500 rounded-full" />
              <span className="text-caption text-error-600 dark:text-error-400">Sync Fehler</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

TourHeader.displayName = "TourHeader";

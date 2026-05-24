"use client";

export type SyncStatus = "synced" | "pending" | "error" | "offline";

export interface TourSyncPillProps {
  status: SyncStatus;
  lastSync?: string;
  size?: "sm" | "md";
}

export function TourSyncPill({ status, lastSync, size = "md" }: TourSyncPillProps) {
  const config = {
    synced: {
      label: "Synchronisiert",
      color: "bg-green-100 text-green-700",
      dotColor: "bg-green-500",
    },
    pending: {
      label: "Ausstehend",
      color: "bg-amber-100 text-amber-700",
      dotColor: "bg-amber-500",
    },
    error: {
      label: "Fehler",
      color: "bg-red-100 text-red-700",
      dotColor: "bg-red-500",
    },
    offline: {
      label: "Offline",
      color: "bg-gray-100 text-gray-700",
      dotColor: "bg-gray-400",
    },
  }[status];

  const sizeClasses = size === "sm" ? "text-xs px-2 py-0.5" : "text-sm px-3 py-1";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full ${config.color} ${sizeClasses} font-medium`}
      aria-label={`Sync-Status: ${config.label}${lastSync ? `, zuletzt synchronisiert: ${lastSync}` : ""}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dotColor}`} />
      {config.label}
      {lastSync && size !== "sm" && <span className="opacity-75">({lastSync})</span>}
    </span>
  );
}

"use client";

export interface OfflineIndicatorProps {
  isOnline: boolean;
}

export function OfflineIndicator({ isOnline }: OfflineIndicatorProps) {
  if (isOnline) return null;

  return (
    <div className="sticky top-0 z-50 w-full bg-yellow-50 border-b-2 border-yellow-400 p-3 text-center">
      <p className="text-sm font-medium text-yellow-900">
        📡 Offline – Änderungen werden synchronisiert, wenn Verbindung verfügbar
        ist
      </p>
    </div>
  );
}

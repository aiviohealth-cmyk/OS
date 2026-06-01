"use client";

interface CareContinuityBadgeProps {
  primaryCaregiverId?: string;
  showDetails?: boolean;
}

export function CareContinuityBadge({
  primaryCaregiverId,
  showDetails = false,
}: CareContinuityBadgeProps) {
  if (!primaryCaregiverId) {
    return null;
  }

  return (
    <div className="inline-flex items-center gap-1.5 px-2 py-1 bg-[var(--brand-mist)] border border-[var(--brand-mist)] rounded-md">
      <div className="w-2 h-2 rounded-full bg-[var(--brand-ink)] animate-pulse" />
      <span className="text-xs font-medium text-[var(--brand-ink)]">
        Kontinuität: Primäre Pflegekraft
      </span>
      {showDetails && (
        <span className="text-xs text-[var(--brand-ink)]">ID: {primaryCaregiverId}</span>
      )}
    </div>
  );
}

interface CareContinuityAlertProps {
  hasChanged: boolean;
  previousCaregiverId?: string;
  newCaregiverId?: string;
}

export function CareContinuityAlert({
  hasChanged,
  previousCaregiverId,
  newCaregiverId,
}: CareContinuityAlertProps) {
  if (!hasChanged) return null;

  return (
    <div className="flex items-center gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
      <svg
        className="w-5 h-5 text-yellow-600"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
      </svg>
      <div className="flex-1">
        <p className="text-sm font-medium text-yellow-800">Wechsel der primären Pflegekraft</p>
        <p className="text-xs text-yellow-700 mt-0.5">
          {previousCaregiverId && newCaregiverId
            ? `Von ${previousCaregiverId} zu ${newCaregiverId}`
            : "Bitte kontinuierliche Betreuung sicherstellen"}
        </p>
      </div>
    </div>
  );
}

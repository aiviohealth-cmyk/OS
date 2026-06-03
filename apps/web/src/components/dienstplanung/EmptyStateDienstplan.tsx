"use client";

type EmptyVariant = "no-staff" | "no-shifts" | "filter-empty" | "error";

export interface EmptyStateDienstplanProps {
  variant: EmptyVariant;
  monat?: string;
  onPrimaryAction?: () => void;
  onResetFilter?: () => void;
}

export function EmptyStateDienstplan({
  variant,
  monat,
  onPrimaryAction,
  onResetFilter,
}: EmptyStateDienstplanProps) {
  const content = {
    "no-staff": {
      title: "Noch keine Mitarbeiter",
      description:
        "Fügen Sie Ihren ersten Mitarbeiter hinzu, um mit der Dienstplanung zu beginnen.",
      actionLabel: "Mitarbeiter hinzufügen",
      showReset: false,
    },
    "no-shifts": {
      title: `Keine Schichten für ${monat || "diesen Monat"}`,
      description: "Erstellen Sie Schichten manuell oder nutzen Sie die automatische Generierung.",
      actionLabel: "Dienstplan generieren",
      showReset: false,
    },
    "filter-empty": {
      title: "Keine Ergebnisse",
      description: "Ihre Filtereinstellungen ergeben keine Treffer.",
      actionLabel: "Filter zurücksetzen",
      showReset: true,
    },
    error: {
      title: "Fehler beim Laden",
      description: "Bitte versuchen Sie es erneut.",
      actionLabel: "Neu laden",
      showReset: false,
    },
  }[variant];

  return (
    <div className="bg-white rounded-xl shadow border border-gray-100 p-12 text-center">
      <div className="mb-4 flex justify-center">
        <svg
          className="h-24 w-24 flex-shrink-0 text-brand-mist"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          {variant === "error" ? (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          )}
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{content.title}</h3>
      <p className="text-gray-500 mb-6">{content.description}</p>
      <div className="flex gap-3 justify-center">
        {!content.showReset && onPrimaryAction && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-medium"
          >
            {content.actionLabel}
          </button>
        )}
        {content.showReset && onResetFilter && (
          <button
            type="button"
            onClick={onResetFilter}
            className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-medium"
          >
            {content.actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

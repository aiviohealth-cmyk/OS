"use client";

interface DemoBannerProps {
  onExitDemo: () => void;
}

export default function DemoBanner({ onExitDemo }: DemoBannerProps) {
  return (
    <output
      aria-label="Demo-System verlassen"
      className="fixed top-0 left-0 right-0 z-1000 bg-gradient-to-r from-yellow-200 to-yellow-300 text-yellow-900 rounded-b-lg py-2 px-4 text-sm font-medium shadow-sm"
    >
      <div className="flex items-center justify-between max-w-4xl mx-auto">
        <div className="flex items-center gap-2">
          <svg
            className="w-5 h-5 flex-shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 10V3L4 14h7v7l9-11h-7z"
            />
          </svg>
          <span className="font-semibold">Demo-Modus</span>
          <span className="hidden sm:inline text-xs">Daten werden nicht gespeichert</span>
        </div>
        <button
          type="button"
          onClick={onExitDemo}
          className="ml-4 whitespace-nowrap text-xs font-semibold px-3 py-1.5 bg-yellow-900 text-yellow-50 rounded-md hover:bg-yellow-800 active:bg-yellow-900 transition-colors"
        >
          Demo beenden
        </button>
      </div>
    </output>
  );
}

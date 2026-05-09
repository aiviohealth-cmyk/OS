import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dokumentation – Aivio Health",
};

export default function DokuPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-4">
        <h1 className="text-xl font-semibold text-gray-900">Dokumentation</h1>
      </header>

      <div className="max-w-lg mx-auto px-4 py-6 flex flex-col gap-3">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest px-1 mb-1">
          Eingabe
        </p>

        <Link
          href="/doku/voice"
          className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-center gap-4 active:scale-95 transition-transform"
        >
          <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center flex-shrink-0">
            <MicIcon className="w-6 h-6 text-red-500" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-gray-900">
              Sprach-Dokumentation
            </h2>
            <p className="text-sm text-gray-400 mt-0.5">
              Diktieren und als Text speichern
            </p>
          </div>
          <ChevronRightIcon className="w-5 h-5 text-gray-300 flex-shrink-0" />
        </Link>
      </div>
    </main>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" y1="19" x2="12" y2="23" />
      <line x1="8" y1="23" x2="16" y2="23" />
    </svg>
  );
}

function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

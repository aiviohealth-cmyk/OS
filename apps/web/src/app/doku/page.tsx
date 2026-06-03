import type { Metadata } from "next";
import Link from "next/link";
import { Mic, ChevronRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Dokumentation – Aivio Health",
};

export default function DokuPage() {
  return (
    <main className="min-h-screen bg-[var(--brand-mist)]">
      <header className="bg-white border-b border-[var(--gray-200)] px-4 py-4">
        <h1 className="text-xl font-semibold text-[var(--brand-ink)]">Dokumentation</h1>
      </header>

      <div className="max-w-lg mx-auto px-4 py-6 flex flex-col gap-3">
        <p className="text-xs font-semibold text-[var(--gray-500)] uppercase tracking-widest px-1 mb-1">
          Eingabe
        </p>

        <Link
          href="/doku/voice"
          className="btn-ai--border bg-white rounded-2xl p-5 shadow-sm flex items-center gap-4 active:scale-95 transition-transform min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
          aria-label="Sprach-Dokumentation öffnen"
        >
          <div className="w-12 h-12 bg-[var(--ai-gradient)] rounded-xl flex items-center justify-center flex-shrink-0 min-w-[48px] min-h-[48px]">
            <Mic className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-semibold text-[var(--brand-ink)]">Sprach-Dokumentation</h2>
            <p className="text-sm text-[var(--gray-500)] mt-0.5">
              Diktieren und als Text speichern
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-[var(--gray-400)] flex-shrink-0" />
        </Link>
      </div>
    </main>
  );
}

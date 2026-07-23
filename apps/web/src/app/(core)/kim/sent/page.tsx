"use client";

import { useRouter } from "next/navigation";
import { Send, Clock, ArrowLeft } from "lucide-react";

export default function KimSentPage() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => router.push("/kim")}
          className="inline-flex items-center gap-2 min-h-[44px] min-w-[44px] text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 rounded"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Posteingang</span>
        </button>
      </div>

      <div className="flex items-center gap-4 border-b border-gray-200 pb-2">
        <button
          type="button"
          onClick={() => router.push("/kim")}
          className="pb-2 px-1 text-sm font-medium text-gray-500 hover:text-gray-700 border-b-2 border-transparent transition-colors"
        >
          Posteingang
        </button>
        <button
          type="button"
          className="pb-2 px-1 text-sm font-semibold text-[var(--brand-ink)] border-b-2 border-[var(--brand-ink)]"
        >
          Postausgang
        </button>
      </div>

      <div className="flex flex-col items-center justify-center py-16 gap-4 text-center bg-[var(--surface-warm-2)] shadow-elev-2 rounded-xl p-8">
        <Clock className="h-20 w-20 text-[var(--text-primary)]" />
        <h3 className="text-h3 font-semibold text-[var(--text-primary)]">
          Postausgang — demnächst verfügbar
        </h3>
        <p className="text-body text-[var(--text-secondary)] max-w-md">
          Die Anzeige gesendeter Nachrichten wird in Kürze verfügbar sein. Der zugehörige
          Backend-Endpunkt ist in Entwicklung.
        </p>
        <button
          type="button"
          onClick={() => router.push("/kim")}
          className="mt-4 inline-flex items-center justify-center gap-2 min-h-[44px] min-w-[44px] px-6 py-3 bg-[var(--brand-ink)] text-white font-medium rounded-lg hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>Zum Posteingang</span>
        </button>
      </div>
    </div>
  );
}

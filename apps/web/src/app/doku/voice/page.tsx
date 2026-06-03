"use client";

import { type VoiceDraft, VoiceRecorder } from "@/components/organisms/VoiceRecorder";
import { API_BASE } from "@/lib/constants";
import Link from "next/link";
import { useState } from "react";

export default function VoiceDokuPage() {
  const [draft, setDraft] = useState<VoiceDraft | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const handleTranscriptReady = (d: VoiceDraft) => {
    setDraft(d);
    setConfirmed(false);
    setConfirmError(null);
  };

  const handleConfirm = async () => {
    if (!draft) return;
    setConfirming(true);
    setConfirmError(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/voice/document/${draft.draftId}/confirm`, {
        method: "PATCH",
        credentials: "include",
      });
      if (!res.ok) throw new Error(`Fehler beim Bestätigen (${res.status})`);
      setConfirmed(true);
    } catch (err) {
      setConfirmError(err instanceof Error ? err.message : "Fehler beim Speichern");
    } finally {
      setConfirming(false);
    }
  };

  const handleReset = () => {
    setDraft(null);
    setConfirmed(false);
    setConfirmError(null);
  };

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-4 py-4 flex items-center gap-3 sticky top-0 z-10">
        <Link
          href="/doku"
          className="text-[var(--brand-ink)] flex items-center gap-1 text-sm font-medium py-1"
          aria-label="Zurück zur Dokumentation"
        >
          <ChevronLeftIcon className="w-4 h-4" />
          Dokumentation
        </Link>
        <h1 className="text-base font-semibold text-gray-900">Sprach-Dokumentation</h1>
      </header>

      <div className="max-w-lg mx-auto px-4 py-6 flex flex-col gap-4">
        {confirmed ? (
          <SuccessView onNewRecording={handleReset} />
        ) : (
          <>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
              <VoiceRecorder onTranscriptReady={handleTranscriptReady} />
            </div>

            {draft && (
              <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-3">
                  Transkript
                </h2>
                <p className="text-gray-800 leading-relaxed whitespace-pre-wrap text-base">
                  {draft.transcript}
                </p>

                {confirmError && <p className="mt-3 text-sm text-red-600">{confirmError}</p>}

                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={confirming}
                  className="mt-5 w-full py-4 bg-[var(--brand-ink)] text-white font-semibold rounded-xl text-base disabled:opacity-50 active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-[var(--brand-ink)] focus:ring-opacity-20"
                >
                  {confirming ? "Wird gespeichert…" : "Dokumentation bestätigen"}
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-3 w-full py-3 text-gray-500 text-sm rounded-xl active:scale-95 transition-transform"
                >
                  Verwerfen &amp; neu aufnehmen
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function SuccessView({ onNewRecording }: { onNewRecording: () => void }) {
  return (
    <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 flex flex-col items-center gap-4 text-center">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
        <CheckIcon className="w-8 h-8 text-green-600" />
      </div>
      <h2 className="text-xl font-semibold text-gray-900">Gespeichert</h2>
      <p className="text-gray-500 text-sm">
        Die Sprach-Dokumentation wurde erfolgreich gespeichert.
      </p>
      <div className="flex flex-col w-full gap-3 mt-2">
        <Link
          href="/doku"
          className="w-full py-4 bg-[var(--brand-ink)] text-white font-semibold rounded-xl text-center active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-[var(--brand-ink)] focus:ring-opacity-20"
        >
          Zurück zur Dokumentation
        </Link>
        <button
          type="button"
          onClick={onNewRecording}
          className="w-full py-3 text-gray-500 text-sm rounded-xl active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-[var(--brand-ink)] focus:ring-opacity-20"
        >
          Neue Aufnahme starten
        </button>
      </div>
    </div>
  );
}

function ChevronLeftIcon({ className }: { className?: string }) {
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
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function CheckIcon({ className }: { className?: string }) {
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
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

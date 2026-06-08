"use client";

import { type VoiceDraft, VoiceRecorder } from "@/components/organisms/VoiceRecorder";
import { AIStreamingOutput } from "@/components/atoms/AIStreamingOutput";
import { API_BASE } from "@/lib/constants";
import { ChevronLeft, Check, AlertCircle, FileText, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function VoiceDokuPage() {
  const [draft, setDraft] = useState<VoiceDraft | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("");
  const [streamingContent, setStreamingContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);

  const handleTranscriptReady = (d: VoiceDraft) => {
    setDraft(d);
    setTranscript(d.transcript);
    setStreamingContent(d.transcript);
    setIsStreaming(true);
    setConfirmed(false);
    setConfirmError(null);
  };

  const handleStopStreaming = () => {
    setIsStreaming(false);
  };

  const handleRetryStreaming = () => {
    setIsStreaming(true);
    setStreamingContent(transcript);
  };

  const handleRephrase = () => {
    setStreamingContent("Alternative Formulierung des Transkripts...");
  };

  const handleTranscriptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTranscript(e.target.value);
  };

  const handleConfirm = async () => {
    if (!draft) return;
    setConfirming(true);
    setConfirmError(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/voice/document/${draft.draftId}/confirm`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overrides: { transcript } }),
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
    setTranscript("");
    setStreamingContent("");
    setIsStreaming(false);
    setConfirmed(false);
    setConfirmError(null);
  };

  const sources = [
    {
      label: "SGB XI §14",
      url: "https://www.gesetze-im-internet.de/sgb_11/__14.html",
      icon: <FileText className="w-3 h-3" />,
    },
    {
      label: "Pflege-Richtlinien",
      url: "https://www.bundesgesundheitsministerium.de",
      icon: <ExternalLink className="w-3 h-3" />,
    },
  ];

  const transcriptPreview = transcript.length > 200 ? `${transcript.slice(0, 200)}...` : transcript;

  return (
    <main className="min-h-screen bg-[var(--brand-mist)] dark:bg-[var(--surface-base)]">
      <header className="bg-white dark:bg-[var(--surface-base)] border-b border-[var(--gray-200)] dark:border-[var(--gray-600)] px-4 py-4 flex items-center gap-3 sticky top-0 z-10">
        <Link
          href="/doku"
          className="text-[var(--brand-ink)] flex items-center gap-1 text-sm font-medium py-1 min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2 rounded-lg px-2"
          aria-label="Zurück zur Dokumentation"
        >
          <ChevronLeft className="w-4 h-4" />
          Dokumentation
        </Link>
        <h1 className="text-base font-semibold text-[var(--brand-ink)]">Sprach-Dokumentation</h1>
      </header>

      <div className="max-w-lg mx-auto px-4 py-6 flex flex-col gap-4">
        {confirmed ? (
          <SuccessView onNewRecording={handleReset} transcript={transcript} />
        ) : (
          <>
            <div className="bg-white dark:bg-[var(--surface-base)] rounded-2xl shadow-sm border border-[var(--gray-200)] dark:border-[var(--gray-600)]">
              <VoiceRecorder onTranscriptReady={handleTranscriptReady} />
            </div>

            {draft && (
              <div className="bg-white dark:bg-[var(--surface-base)] rounded-2xl p-5 shadow-sm border border-[var(--gray-200)] dark:border-[var(--gray-600)]">
                <h2 className="text-xs font-semibold text-[var(--gray-500)] dark:text-[var(--gray-400)] uppercase tracking-widest mb-3">
                  Transkript
                </h2>
                {isStreaming ? (
                  <AIStreamingOutput
                    content={streamingContent}
                    isStreaming={isStreaming}
                    onStop={handleStopStreaming}
                    onRetry={handleRetryStreaming}
                    onRephrase={handleRephrase}
                    sources={sources}
                    confidence="high"
                  />
                ) : (
                  <textarea
                    value={transcript}
                    onChange={handleTranscriptChange}
                    className="w-full min-h-[200px] p-4 text-base text-[var(--brand-ink)] dark:text-[var(--gray-100)] leading-relaxed bg-gray-50 dark:bg-[var(--surface-warm-2)] border border-[var(--gray-200)] dark:border-[var(--gray-600)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-transparent resize-none"
                    aria-label="Transkript bearbeiten"
                  />
                )}

                {confirmError && (
                  <div className="mt-3 flex items-start gap-2 p-3 border border-red-500 rounded-xl bg-red-50">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-600">{confirmError}</p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={confirming}
                  className="mt-5 w-full py-4 bg-[var(--brand-ink)] text-white font-semibold rounded-xl text-base disabled:opacity-50 active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-[var(--brand-ink)] focus:ring-opacity-20 min-h-[44px]"
                >
                  {confirming ? "Wird gespeichert…" : "Dokumentation bestätigen"}
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-3 w-full py-3 text-[var(--gray-500)] text-sm rounded-xl active:scale-95 transition-transform min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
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

function SuccessView({
  onNewRecording,
  transcript,
}: { onNewRecording: () => void; transcript: string }) {
  const preview = transcript.length > 200 ? `${transcript.slice(0, 200)}...` : transcript;

  return (
    <div className="bg-white dark:bg-[var(--surface-base)] rounded-2xl p-8 shadow-sm border border-[var(--gray-200)] dark:border-[var(--gray-600)] flex flex-col items-center gap-4 text-center">
      <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
        <Check className="w-8 h-8 text-green-600 dark:text-green-400" />
      </div>
      <h2 className="text-xl font-semibold text-[var(--brand-ink)] dark:text-[var(--gray-100)]">
        Gespeichert
      </h2>
      <p className="text-[var(--gray-500)] dark:text-[var(--gray-400)] text-sm">
        Die Sprach-Dokumentation wurde erfolgreich gespeichert.
      </p>
      <div className="w-full mt-2 p-4 bg-gray-50 dark:bg-[var(--surface-warm-2)] rounded-xl border border-[var(--gray-200)] dark:border-[var(--gray-600)] text-left">
        <p className="text-sm text-[var(--brand-ink)] dark:text-[var(--gray-100)] leading-relaxed">
          {preview}
        </p>
      </div>
      <div className="flex flex-col w-full gap-3 mt-2">
        <Link
          href="/doku"
          className="w-full py-4 bg-[var(--brand-ink)] text-white font-semibold rounded-xl text-center active:scale-95 transition-transform focus:outline-none focus:ring-4 focus:ring-[var(--brand-ink)] focus:ring-opacity-20 min-h-[44px]"
        >
          Zurück zur Dokumentation
        </Link>
        <button
          type="button"
          onClick={onNewRecording}
          className="w-full py-3 text-[var(--gray-500)] text-sm rounded-xl active:scale-95 transition-transform min-h-[44px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ink)] focus-visible:ring-offset-2"
        >
          Neue Aufnahme starten
        </button>
      </div>
    </div>
  );
}

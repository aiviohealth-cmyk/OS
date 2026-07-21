"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Mail, Paperclip } from "lucide-react";
import type { KimNachricht } from "@/lib/api/kim";
import { getKimInbox } from "@/lib/api/kim";
import { KimStatusBadge } from "@/components/kim/KimStatusBadge";
import { toast } from "@/components/ui/Toaster";

export default function KimMessageDetailPage() {
  const { messageId } = useParams<{ messageId: string }>();
  const router = useRouter();
  const [message, setMessage] = useState<KimNachricht | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMessage() {
      try {
        const response = await getKimInbox();
        const found = (response.data ?? []).find((m) => m.id === messageId);
        if (found) {
          setMessage(found);
        } else {
          toast.error("Nachricht nicht gefunden");
        }
      } catch {
        toast.error("Nachricht konnte nicht geladen werden");
      } finally {
        setLoading(false);
      }
    }
    loadMessage();
  }, [messageId]);

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 bg-gray-100 rounded" />
        <div className="h-64 bg-gray-100 rounded-xl" />
      </div>
    );
  }

  if (!message) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <Mail className="h-16 w-16 text-gray-300" />
        <p className="text-body text-[var(--text-secondary)]">Nachricht nicht gefunden</p>
        <button
          type="button"
          onClick={() => router.push("/kim")}
          className="px-4 py-2 text-sm font-medium bg-[var(--brand-ink)] text-white rounded-lg"
        >
          Zurück zum Posteingang
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 rounded min-h-[44px] min-w-[44px]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Zurück
      </button>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h1 className="text-h3 font-bold text-[var(--text-primary)]">
            {message.betreff || "(Kein Betreff)"}
          </h1>
        </div>

        <div className="px-6 py-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Absender
              </span>
              <p className="text-sm text-gray-900 mt-1">{message.absenderKim}</p>
            </div>
            <div>
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Empfänger
              </span>
              <p className="text-sm text-gray-900 mt-1">{message.empfaengerKim}</p>
            </div>
            <div>
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Empfangen am
              </span>
              <p className="text-sm text-gray-900 mt-1">
                {message.empfangenAm
                  ? new Date(message.empfangenAm).toLocaleString("de-DE", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : "—"}
              </p>
            </div>
            <div>
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </span>
              <div className="mt-1">
                <KimStatusBadge status={message.status} />
              </div>
            </div>
            {message.dienstkennung && (
              <div>
                <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Dienstkennung
                </span>
                <p className="text-sm text-gray-900 mt-1">{message.dienstkennung}</p>
              </div>
            )}
          </div>

          <div className="border-t border-gray-100 pt-4">
            <h2 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
              Nachricht
            </h2>
            <p className="text-sm text-gray-900 whitespace-pre-wrap">{message.nachrichtBody}</p>
          </div>

          {message.anhaenge && message.anhaenge.length > 0 && (
            <div className="border-t border-gray-100 pt-4">
              <h2 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                Anhänge ({message.anhaenge.length})
              </h2>
              <ul className="space-y-2">
                {message.anhaenge.map((a, idx) => (
                  <li key={`${a.dateiname}-${idx}`}>
                    <button
                      type="button"
                      onClick={() =>
                        toast.error(
                          "Download vorübergehend nicht verfügbar (TI-Gateway wird eingerichtet)"
                        )
                      }
                      className="inline-flex items-center gap-2 text-sm text-[var(--brand-ink)] hover:text-[var(--brand-slate)] transition-colors min-h-[44px] min-w-[44px] px-2"
                    >
                      <Paperclip className="h-4 w-4" aria-hidden="true" />
                      <span>{a.dateiname}</span>
                      <span className="text-xs text-gray-400">({formatBytes(a.groesseBytes)})</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

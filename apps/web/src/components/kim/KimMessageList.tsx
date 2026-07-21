"use client";

import { useRouter } from "next/navigation";
import { Mail, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import type { KimNachricht } from "@/lib/api/kim";
import { KimStatusBadge } from "./KimStatusBadge";

interface KimMessageListProps {
  messages: KimNachricht[];
}

export function KimMessageList({ messages }: KimMessageListProps) {
  const router = useRouter();

  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4 text-center bg-[var(--surface-warm-2)] shadow-elev-2 rounded-xl p-8">
        <Mail className="h-20 w-20 text-[var(--text-primary)]" />
        <h3 className="text-h3 font-semibold text-[var(--text-primary)]">Keine Nachrichten</h3>
        <p className="text-body text-[var(--text-secondary)] max-w-md">
          Ihr Posteingang ist leer. Neue Nachrichten werden automatisch synchronisiert, sobald das
          TI-Gateway eingerichtet ist.
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden bg-white">
      {messages.map((msg) => (
        <button
          key={msg.id}
          type="button"
          onClick={() => router.push(`/kim/${msg.id}`)}
          className="w-full text-left px-4 py-4 md:px-6 hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-ink"
        >
          <div className="flex items-start gap-3">
            <Mail className="mt-1 h-5 w-5 shrink-0 text-gray-400" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-medium text-sm text-gray-900 truncate">
                  {msg.betreff || "(Kein Betreff)"}
                </span>
                <span className="text-xs text-gray-500 shrink-0">
                  {msg.empfangenAm
                    ? new Date(msg.empfangenAm).toLocaleDateString("de-DE", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                      })
                    : ""}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500 truncate">Von: {msg.absenderKim}</span>
                {msg.dienstkennung && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                    {formatDienstkennung(msg.dienstkennung)}
                  </span>
                )}
                <KimStatusBadge status={msg.status} />
              </div>
              {msg.anhaenge && msg.anhaenge.length > 0 && (
                <div className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-3.5 w-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m18.375 12.739-7.693 7.693a4.5 4.5 0 0 1-6.364-6.364l10.94-10.94A3 3 0 1 1 19.5 7.372L8.552 18.32m.009-.01-.01.01a.75.75 0 1 1-1.06-1.06l8.49-8.49"
                    />
                  </svg>
                  {msg.anhaenge.length} {msg.anhaenge.length === 1 ? "Anhang" : "Anhänge"}
                </div>
              )}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}

function formatDienstkennung(kennung: string): string {
  if (kennung.includes("abrech")) return "Abrechnung";
  if (kennung.includes("eArztbrief")) return "eArztbrief";
  if (kennung.includes("kommunikation")) return "Kommunikation";
  if (kennung.includes("2022")) return "KIM";
  return kennung;
}

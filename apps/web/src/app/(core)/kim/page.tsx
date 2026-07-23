"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import { Plus, RefreshCw, Search, Mail } from "lucide-react";
import type { KimNachricht } from "@/lib/api/kim";
import { getKimInbox, syncKimInbox } from "@/lib/api/kim";
import { KimMessageList } from "@/components/kim/KimMessageList";
import { toast } from "@/components/ui/Toaster";

const DIENSTKENNUNG_FILTER = [
  { value: "", label: "Alle" },
  { value: "abrech", label: "Abrechnung" },
  { value: "eArztbrief", label: "eArztbrief" },
  { value: "kommunikation", label: "Kommunikation" },
  { value: "sonstige", label: "Sonstige" },
];

export default function KimInboxPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<KimNachricht[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [dienstkennungFilter, setDienstkennungFilter] = useState("");

  const fetchInbox = useCallback(async () => {
    try {
      setLoading(true);
      const response = await getKimInbox({
        dienstkennung: dienstkennungFilter || undefined,
      });
      setMessages(response.data ?? []);
    } catch {
      toast.error("Posteingang konnte nicht geladen werden");
    } finally {
      setLoading(false);
    }
  }, [dienstkennungFilter]);

  useEffect(() => {
    fetchInbox();
  }, [fetchInbox]);

  const handleSync = async () => {
    try {
      setSyncing(true);
      const result = await syncKimInbox();
      toast.success(`${result.data.synced} neue Nachricht(en) synchronisiert`);
      await fetchInbox();
    } catch (err: unknown) {
      const error = err as { status?: number };
      if (error.status === 503) {
        toast.error("TI-Gateway wird eingerichtet — Synchronisation vorübergehend nicht verfügbar");
      } else {
        toast.error("Synchronisation fehlgeschlagen");
      }
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-h2 font-bold text-[var(--text-primary)]">TI-Postfach</h1>
          <p className="text-body text-[var(--text-secondary)] mt-1">
            Eingehende KIM-Nachrichten und Abrechnungsdokumente
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="inline-flex items-center gap-2 min-h-[44px] min-w-[44px] px-4 py-2.5 text-sm font-medium border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label="Posteingang synchronisieren"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} aria-hidden="true" />
            <span className="hidden sm:inline">Sync</span>
          </button>
          <button
            type="button"
            onClick={() => router.push("/kim/compose")}
            className="inline-flex items-center gap-2 min-h-[44px] min-w-[44px] px-4 py-2.5 text-sm font-medium bg-[var(--brand-ink)] text-white rounded-lg hover:bg-[var(--brand-slate)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-2"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Verfassen</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-xs">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"
            aria-hidden="true"
          />
          <select
            value={dienstkennungFilter}
            onChange={(e) => setDienstkennungFilter(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-gray-200 rounded-lg bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-ink focus-visible:ring-offset-1 appearance-none cursor-pointer"
            aria-label="Filter nach Dienstkennung"
          >
            {DIENSTKENNUNG_FILTER.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-4 border-b border-gray-200 pb-2">
        <button
          type="button"
          className="pb-2 px-1 text-sm font-semibold text-[var(--brand-ink)] border-b-2 border-[var(--brand-ink)]"
        >
          Posteingang ({messages.length})
        </button>
        <button
          type="button"
          onClick={() => router.push("/kim/sent")}
          className="pb-2 px-1 text-sm font-medium text-gray-500 hover:text-gray-700 border-b-2 border-transparent transition-colors"
        >
          Postausgang
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton loader
            <div key={`skeleton-${i}`} className="h-20 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <KimMessageList messages={messages} />
      )}
    </div>
  );
}

<<<<<<< HEAD
"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { docClient } from "@/lib/api/documentation";
import { OfflineIndicator } from "@/components/offline-indicator";

interface DocEntry {
  id: string;
  docType: string;
  status: string;
  createdAt: string;
  content: Record<string, unknown>;
}

export default function DocumentationPage() {
  const router = useRouter();
  const params = useParams();
  const patientId = params?.patientId as string;

  const [entries, setEntries] = useState<DocEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const loadDocs = async () => {
      try {
        setLoading(true);
        const result = await docClient.listPatientDocuments(patientId);
        setEntries(result.data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load documents");
      } finally {
        setLoading(false);
      }
    };
    loadDocs();
    const setOnline = () => setIsOnline(true);
    const setOffline = () => setIsOnline(false);
    window.addEventListener("online", setOnline);
    window.addEventListener("offline", setOffline);
    return () => {
      window.removeEventListener("online", setOnline);
      window.removeEventListener("offline", setOffline);
    };
  }, [patientId]);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      const result = await docClient.listPatientDocuments(patientId);
      setEntries(result.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documents");
    } finally {
      setLoading(false);
    }
  };

  const handleNewVisitNote = async () => {
    try {
      const result = await docClient.createDocumentEntry(patientId, {
        docType: "VISIT_NOTE",
        content: { timestamp: new Date().toISOString() },
        clientId: crypto.randomUUID?.() || Date.now().toString(),
      });
      router.push(`/doku/${patientId}/visit-notes/${result.data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create visit note");
    }
  };

  const docTypeLabel: Record<string, string> = {
    VISIT_NOTE: "Visit Documentation",
    SIS: "SIS Assessment",
    CARE_PLAN: "Care Plan",
    WOUND: "Wound Documentation",
    MEDICATION: "Medication Note",
    CUSTOM: "Custom Entry",
  };

  const docTypeColor: Record<string, string> = {
    VISIT_NOTE: "blue",
    SIS: "purple",
    CARE_PLAN: "green",
    WOUND: "red",
    MEDICATION: "yellow",
    CUSTOM: "gray",
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <OfflineIndicator isOnline={isOnline} />

      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Pflegedokumentation</h1>
          <button
            type="button"
            onClick={handleNewVisitNote}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            + Quick Note
          </button>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center h-40">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 mb-4">Keine Dokumentationen vorhanden.</p>
            <button
              type="button"
              onClick={handleNewVisitNote}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700"
            >
              Create First Documentation
            </button>
          </div>
        ) : (
          <div className="grid gap-4">
            {entries.map((entry) => (
              <Link
                key={entry.id}
                href={`/doku/${patientId}/entries/${entry.id}`}
                className="block p-4 bg-white rounded-lg border border-gray-200 hover:border-blue-500 hover:shadow-md transition-all"
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold text-lg text-gray-900">
                      {docTypeLabel[entry.docType] || entry.docType}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {new Date(entry.createdAt).toLocaleString("de-DE")}
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium bg-${docTypeColor[entry.docType] || "gray"}-100 text-${docTypeColor[entry.docType] || "gray"}-800`}
                  >
                    {entry.status}
                  </span>
                </div>
                <p className="text-gray-600 text-sm">
                  {typeof entry.content === "object" && entry.content.summary
                    ? String(entry.content.summary)
                    : "No summary available"}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
=======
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
            <h2 className="font-semibold text-gray-900">Sprach-Dokumentation</h2>
            <p className="text-sm text-gray-400 mt-0.5">Diktieren und als Text speichern</p>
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
>>>>>>> develop
  );
}

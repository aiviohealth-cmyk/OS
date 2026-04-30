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
  );
}

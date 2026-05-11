"use client";

import { useState, useCallback } from "react";

export type DocumentType = "kv" | "arztbrief" | "bescheid" | "pflegeplanung" | "sonstiges";

export interface ClientDocument {
  id: string;
  patientId: string;
  name: string;
  type: DocumentType;
  uploadedBy: string;
  uploadedAt: string;
  size: number;
  url?: string;
}

const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  kv: "Kostenvoranschlag",
  arztbrief: "Arztbrief",
  bescheid: "Bescheid",
  pflegeplanung: "Pflegeplanung",
  sonstiges: "Sonstiges",
};

const DEMO_DOCUMENTS: ClientDocument[] = [
  {
    id: "1",
    patientId: "1",
    name: "KV_Mustermann_2024.pdf",
    type: "kv",
    uploadedBy: "Maria Schmidt",
    uploadedAt: "2024-05-10T10:30:00Z",
    size: 245000,
  },
  {
    id: "2",
    patientId: "1",
    name: "Arztbrief_Dr_Meyer.pdf",
    type: "arztbrief",
    uploadedBy: "Maria Schmidt",
    uploadedAt: "2024-05-08T14:15:00Z",
    size: 128000,
  },
  {
    id: "3",
    patientId: "1",
    name: "Pflegeplanung_Q2_2024.pdf",
    type: "pflegeplanung",
    uploadedBy: "Thomas Weber",
    uploadedAt: "2024-05-05T09:00:00Z",
    size: 312000,
  },
];

export function DokumenteTab({ patientId }: { patientId: string }) {
  const [documents, setDocuments] = useState<ClientDocument[]>(() =>
    DEMO_DOCUMENTS.filter((doc) => doc.patientId === patientId)
  );
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      setIsUploading(true);
      setError(null);

      try {
        const newDoc: ClientDocument = {
          id: Math.random().toString(36).substring(7),
          patientId,
          name: file.name,
          type: "sonstiges",
          uploadedBy: "Current User",
          uploadedAt: new Date().toISOString(),
          size: file.size,
        };

        setDocuments((prev) => [newDoc, ...prev]);
      } catch (err) {
        setError("Upload fehlgeschlagen. Bitte versuchen Sie es erneut.");
      } finally {
        setIsUploading(false);
        if (event.target) {
          event.target.value = "";
        }
      }
    },
    [patientId]
  );

  const handleDownload = useCallback((doc: ClientDocument) => {
    const link = document.createElement("a");
    link.href = doc.url || "#";
    link.download = doc.name;
    link.click();
  }, []);

  const handleDelete = useCallback((docId: string) => {
    if (confirm("Möchten Sie dieses Dokument wirklich löschen?")) {
      setDocuments((prev) => prev.filter((doc) => doc.id !== docId));
    }
  }, []);

  const sortedDocuments = [...documents].sort(
    (a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Upload section */}
      <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Dokument hochladen
          </h3>
        </div>
        <div className="p-4">
          <label
            className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
              isUploading
                ? "border-blue-400 bg-blue-50"
                : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"
            }`}
          >
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              {isUploading ? (
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2" />
              ) : (
                <>
                  <UploadIcon className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500">
                    <span className="font-semibold text-blue-600">Klicken zum Hochladen</span> oder
                    Datei hierher ziehen
                  </p>
                </>
              )}
            </div>
            <input
              type="file"
              className="hidden"
              onChange={handleFileUpload}
              disabled={isUploading}
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
            />
          </label>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>
      </section>

      {/* Documents list */}
      <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            Dokumente ({sortedDocuments.length})
          </h3>
        </div>

        {sortedDocuments.length === 0 ? (
          <div className="p-12 text-center">
            <FileIcon className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">Keine Dokumente vorhanden</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {sortedDocuments.map((doc) => (
              <li
                key={doc.id}
                className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                  <FileIcon className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{doc.name}</p>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <span>{DOCUMENT_TYPE_LABELS[doc.type]}</span>
                    <span>•</span>
                    <span>{formatDate(doc.uploadedAt)}</span>
                    <span>•</span>
                    <span>{formatSize(doc.size)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownload(doc)}
                    className="p-2 rounded-lg hover:bg-gray-200 text-gray-600 transition-colors"
                    aria-label="Dokument herunterladen"
                  >
                    <DownloadIcon className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(doc.id)}
                    className="p-2 rounded-lg hover:bg-red-100 text-red-600 transition-colors"
                    aria-label="Dokument löschen"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── Icons ───────────────────────────────────────────────────────────────────

function UploadIcon({ className }: { className?: string }) {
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
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function DownloadIcon({ className }: { className?: string }) {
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
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function TrashIcon({ className }: { className?: string }) {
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
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

function FileIcon({ className }: { className?: string }) {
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
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  );
}

"use client";

import { Button } from "@/components/atoms/Button";
import { Card, CardContent, CardHeader } from "@/components/molecules/Card";
import { ConfirmModal } from "@/components/organisms/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Spinner } from "@/components/ui/Spinner";
import { toast } from "@/components/ui/Toaster";
import {
  type AllDocumentItem,
  getAllDocuments,
  uploadEmployeeDocument,
  deleteEmployeeDocument,
  downloadEmployeeDocument,
  downloadQualificationDocument,
} from "@/lib/api/staff";
import { FileText, ShieldCheck } from "lucide-react";
import { Download, FileUp, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

interface StaffDocumentsTabProps {
  staffId: string;
}

type TabId = "qualifikationsnachweise" | "weitere-dokumente";

type DocumentTypeValue = "arbeitsvertrag" | "lohnabrechnung" | "zeugnis" | "zertifikat" | "sonstiges";

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  arbeitsvertrag: "Arbeitsvertrag",
  lohnabrechnung: "Lohnabrechnung",
  zeugnis: "Zeugnis",
  zertifikat: "Zertifikat",
  sonstiges: "Sonstiges",
};

const DOCUMENT_TYPE_OPTIONS = Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function groupByQualification(docs: AllDocumentItem[]): Map<string, AllDocumentItem[]> {
  const grouped = new Map<string, AllDocumentItem[]>();
  for (const doc of docs) {
    const key = doc.qualificationName ?? "Unbekannt";
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(doc);
  }
  return grouped;
}

export function StaffDocumentsTab({ staffId }: StaffDocumentsTabProps) {
  const [activeTab, setActiveTab] = useState<TabId>("qualifikationsnachweise");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [documents, setDocuments] = useState<AllDocumentItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadDocType, setUploadDocType] = useState<DocumentTypeValue>("arbeitsvertrag");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const personalakteDocs = useMemo(
    () => documents.filter((d: AllDocumentItem) => d.kind === "personalakte"),
    [documents],
  );

  const qualNachweisDocs = useMemo(
    () => documents.filter((d: AllDocumentItem) => d.kind === "qualifikation_nachweis"),
    [documents],
  );

  const groupedQualDocs = useMemo(() => groupByQualification(qualNachweisDocs), [qualNachweisDocs]);

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAllDocuments(staffId);
      setDocuments(data);
    } catch {
      setError("Dokumente konnten nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, [staffId]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  async function handleUploadChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file) return;

    setUploading(true);
    try {
      await uploadEmployeeDocument(staffId, file, uploadDocType);
      toast.success(`${file.name} hochgeladen`);
      await loadDocuments();
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch {
      toast.error("Fehler beim Hochladen der Datei.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDeletePersonalakte(docId: string) {
    try {
      await deleteEmployeeDocument(staffId, docId);
      toast.success("Dokument gelöscht");
      await loadDocuments();
    } catch {
      toast.error("Fehler beim Löschen des Dokuments.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleDownloadPersonalakte(docId: string) {
    try {
      const { url } = await downloadEmployeeDocument(staffId, docId);
      window.open(url, "_blank");
    } catch {
      toast.error("Fehler beim Herunterladen.");
    }
  }

  async function handleDownloadQualDoc(assignmentId: string, docId: string) {
    try {
      const { url } = await downloadQualificationDocument(staffId, assignmentId, docId);
      window.open(url, "_blank");
    } catch {
      toast.error("Fehler beim Herunterladen.");
    }
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: "qualifikationsnachweise", label: "Qualifikationsnachweise" },
    { id: "weitere-dokumente", label: "Weitere Dokumente" },
  ];

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }

  const qualEntries: [string, AllDocumentItem[]][] = [];
  groupedQualDocs.forEach((docs, qualName) => {
    qualEntries.push([qualName, docs]);
  });

  return (
    <div className="space-y-6">
      <div className="flex border-b border-gray-200 dark:border-gray-700">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors -mb-px ${
              activeTab === tab.id
                ? "border-[var(--brand-ink)] text-[var(--brand-ink)] dark:text-gray-400 dark:border-gray-400"
                : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "qualifikationsnachweise" && (
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 p-4 text-sm text-red-700 dark:text-red-400">
              {error}
            </div>
          )}

          {qualEntries.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="Keine Qualifikationsnachweise"
              description="Dieser Mitarbeiter hat noch keine hinterlegten Qualifikationsnachweise."
            />
          ) : (
            qualEntries.map(([qualName, docs]: [string, AllDocumentItem[]]) => (
              <Card key={qualName}>
                <CardHeader>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-50">
                    {qualName}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {docs.length} {docs.length === 1 ? "Nachweis" : "Nachweise"}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {docs.map((doc: AllDocumentItem) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText className="w-5 h-5 text-gray-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm text-gray-900 dark:text-gray-50 truncate">
                              {doc.filename || "Nachweis"}
                            </p>
                            <p className="text-xs text-gray-500">
                              {formatDate(doc.uploadedAt)}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleDownloadQualDoc(doc.assignmentId!, doc.id)}
                          aria-label={`${doc.filename ?? "Nachweis"} herunterladen`}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {activeTab === "weitere-dokumente" && (
        <div className="space-y-4">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 p-4 text-sm text-red-700 dark:text-red-400">
              {error}
            </div>
          )}

          <Card>
            <CardHeader>
              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-50">
                Neues Dokument hochladen
              </h3>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="w-full sm:w-48">
                  <label
                    htmlFor="doc-type-select"
                    className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                  >
                    Dokumenttyp
                  </label>
                  <select
                    id="doc-type-select"
                    value={uploadDocType}
                    onChange={(e) => setUploadDocType(e.target.value as DocumentTypeValue)}
                    className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
                  >
                    {DOCUMENT_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    onChange={handleUploadChange}
                    disabled={uploading}
                    className="sr-only"
                    id="file-upload-input"
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    isLoading={uploading}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <FileUp className="w-4 h-4 mr-1" />
                    + Dokument hochladen
                  </Button>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                PDF, JPG, PNG, DOC/DOCX — Max. 20 MB
              </p>
            </CardContent>
          </Card>

          {personalakteDocs.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Keine Dokumente"
              description="Noch keine Dokumente in der Personalakte abgelegt."
            />
          ) : (
            <Card>
              <CardHeader>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-50">
                  Weitere Dokumente ({personalakteDocs.length})
                </h3>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {personalakteDocs.map((doc: AllDocumentItem) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-5 h-5 text-gray-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-900 dark:text-gray-50 truncate">
                              {doc.fileName ?? "Unbekannte Datei"}
                            </span>
                            {doc.documentType && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400">
                                {DOCUMENT_TYPE_LABELS[doc.documentType] ?? doc.documentType}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-0.5">
                            <span className="text-xs text-gray-500">
                              {formatDate(doc.uploadedAt)}
                            </span>
                            {doc.sizeBytes != null && (
                              <span className="text-xs text-gray-400">
                                {formatBytes(doc.sizeBytes)}
                              </span>
                            )}
                            {doc.versionNumber != null && doc.versionNumber > 1 && (
                              <span className="text-xs text-gray-400">
                                v{doc.versionNumber}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleDownloadPersonalakte(doc.id)}
                          aria-label={`${doc.fileName ?? "Datei"} herunterladen`}
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setDeletingId(doc.id)}
                          aria-label={`${doc.fileName ?? "Datei"} löschen`}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <ConfirmModal
        isOpen={deletingId !== null}
        onClose={() => setDeletingId(null)}
        onConfirm={() => deletingId && handleDeletePersonalakte(deletingId)}
        title="Dokument löschen"
        message="Möchten Sie dieses Dokument wirklich dauerhaft löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        variant="danger"
        confirmLabel="Löschen"
        cancelLabel="Abbrechen"
      />
    </div>
  );
}
"use client";

import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { Modal } from "@/components/molecules/Modal";
import { EmptyState } from "@/components/ui/EmptyState";
import { toast } from "@/components/ui/Toaster";
import {
  type CatalogQualification,
  type CatalogQualificationAssignment,
  type QualificationDocument,
  getCatalogQualifications,
  getStaffCatalogQualifications,
  assignCatalogQualification as assignCatalogQualificationApi,
  unassignCatalogQualification,
  getQualificationDocuments,
  uploadQualificationDocument,
  deleteQualificationDocument,
} from "@/lib/api/staff";
import { useEffect, useState, useCallback } from "react";
import { GraduationCap, FileText, Trash2 } from "lucide-react";

interface CatalogQualificationsTabProps {
  staffId: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  berufsabschluss: "Berufsabschluss",
  zusatzqualifikation: "Zusatzqualifikation",
  fortbildung: "Fortbildung",
  basiskompetenzen: "Basiskompetenzen",
  spezialkompetenzen: "Spezialkompetenzen",
  impfnachweis: "Impfnachweis",
  sprachnachweis: "Sprachnachweis",
};

const BUNDESLAND_LABELS: Record<string, string> = {
  BW: "Baden-Württemberg",
  BY: "Bayern",
  BE: "Berlin",
  BB: "Brandenburg",
  HB: "Bremen",
  HH: "Hamburg",
  HE: "Hessen",
  MV: "Mecklenburg-Vorpommern",
  NI: "Niedersachsen",
  NW: "Nordrhein-Westfalen",
  RP: "Rheinland-Pfalz",
  SL: "Saarland",
  SN: "Sachsen",
  ST: "Sachsen-Anhalt",
  SH: "Schleswig-Holstein",
  TH: "Thüringen",
};

const BUNDESLAND_OPTIONS = [
  { value: "BW", label: "Baden-Württemberg" },
  { value: "BY", label: "Bayern" },
  { value: "BE", label: "Berlin" },
  { value: "BB", label: "Brandenburg" },
  { value: "HB", label: "Bremen" },
  { value: "HH", label: "Hamburg" },
  { value: "HE", label: "Hessen" },
  { value: "MV", label: "Mecklenburg-Vorpommern" },
  { value: "NI", label: "Niedersachsen" },
  { value: "NW", label: "Nordrhein-Westfalen" },
  { value: "RP", label: "Rheinland-Pfalz" },
  { value: "SL", label: "Saarland" },
  { value: "SN", label: "Sachsen" },
  { value: "ST", label: "Sachsen-Anhalt" },
  { value: "SH", label: "Schleswig-Holstein" },
  { value: "TH", label: "Thüringen" },
];

export function CatalogQualificationsTab({ staffId }: CatalogQualificationsTabProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [qualifications, setQualifications] = useState<CatalogQualificationAssignment[]>([]);
  const [catalog, setCatalog] = useState<CatalogQualification[]>([]);
  const [selectedBundesland, setSelectedBundesland] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] =
    useState<CatalogQualificationAssignment | null>(null);

  useEffect(() => {
    if (staffId) {
      loadQualifications();
    }
  }, [staffId]);

  const loadQualifications = async () => {
    if (!staffId) return;
    setIsLoading(true);
    try {
      const data = await getStaffCatalogQualifications(staffId);
      setQualifications(data);
    } catch (error) {
      console.error("Failed to load qualifications:", error);
      toast.error("Qualifikationen konnten nicht geladen werden");
    } finally {
      setIsLoading(false);
    }
  };

  const loadCatalog = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getCatalogQualifications(selectedBundesland || undefined);
      setCatalog(data);
    } catch (error) {
      console.error("Failed to load catalog:", error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedBundesland]);

  useEffect(() => {
    if (isCatalogOpen) {
      loadCatalog();
    }
  }, [isCatalogOpen, loadCatalog]);

  const handleAssign = async (qualificationId: string) => {
    if (!staffId) return;
    setIsSaving(true);
    try {
      await assignCatalogQualificationApi(staffId, qualificationId);
      await loadQualifications();
      setIsCatalogOpen(false);
      toast.success("Qualifikation wurde zugewiesen");
    } catch (error) {
      console.error("Failed to assign qualification:", error);
      toast.error("Qualifikation konnte nicht zugewiesen werden");
    } finally {
      setIsSaving(false);
    }
  };

  const handleUnassign = async (assignmentId: string) => {
    if (!staffId) return;
    setIsSaving(true);
    try {
      await unassignCatalogQualification(staffId, assignmentId);
      await loadQualifications();
      toast.success("Qualifikation wurde entfernt");
    } catch (error) {
      console.error("Failed to unassign qualification:", error);
      toast.error("Qualifikation konnte nicht entfernt werden");
    } finally {
      setIsSaving(false);
    }
  };

  const filteredCatalog = catalog.filter((qual) => {
    const matchesSearch =
      qual.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      qual.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-gray-900 dark:text-gray-50">
          Zugewiesene Qualifikationen
        </h4>
        <Button type="button" variant="primary" size="sm" onClick={() => setIsCatalogOpen(true)}>
          + Qualifikation zuweisen
        </Button>
      </div>

      {isLoading ? (
        <div className="p-8 text-center">
          <p className="text-gray-500 dark:text-gray-400">Wird geladen...</p>
        </div>
      ) : qualifications.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="w-10 h-10" />}
          title="Keine Qualifikationen"
          description="Weisen Sie Qualifikationen aus dem Katalog zu"
        />
      ) : (
        <div className="space-y-3">
          {qualifications.map((assignment) => {
            const bundeslandLabel =
              BUNDESLAND_LABELS[assignment.bundesland] || assignment.bundesland;

            return (
              <div
                key={assignment.id}
                className="p-4 rounded-lg border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h5 className="font-medium text-gray-900 dark:text-gray-50">
                        {assignment.qualificationName}
                      </h5>
                    </div>
                    {assignment.qualificationDescription && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                        {assignment.qualificationDescription}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      {bundeslandLabel} • {assignment.documentCount} Nachweis(e)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAssignment(assignment);
                    }}
                    className="p-2 text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                    aria-label="Nachweise bearbeiten"
                  >
                    <FileText className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnassign(assignment.id)}
                    disabled={isSaving}
                    className="p-2 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50"
                    aria-label="Entfernen"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Catalog Selection Modal */}
      <Modal
        isOpen={isCatalogOpen}
        onClose={() => setIsCatalogOpen(false)}
        title="Qualifikation aus Katalog auswählen"
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <label
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                htmlFor="bundesland-select"
              >
                Bundesland
              </label>
              <select
                id="bundesland-select"
                value={selectedBundesland}
                onChange={(e) => {
                  setSelectedBundesland(e.target.value);
                }}
                className="w-full px-3 py-2 text-sm rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Alle</option>
                {BUNDESLAND_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
                htmlFor="catalog-search"
              >
                Suche
              </label>
              <Input
                id="catalog-search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Name oder Beschreibung"
              />
            </div>
          </div>

          {isLoading ? (
            <div className="p-8 text-center">
              <p className="text-gray-500 dark:text-gray-400">Katalog wird geladen...</p>
            </div>
          ) : filteredCatalog.length === 0 ? (
            <EmptyState
              title="Keine Qualifikationen gefunden"
              description="Passen Sie Ihre Suche an"
            />
          ) : (
            <div className="max-h-96 overflow-y-auto space-y-2">
              {filteredCatalog.map((qual) => (
                <div
                  key={qual.id}
                  className="p-3 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <h5 className="font-medium text-gray-900 dark:text-gray-50">{qual.name}</h5>
                      {qual.description && (
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          {qual.description}
                        </p>
                      )}
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                        {CATEGORY_LABELS[qual.category] || qual.category}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => handleAssign(qual.id)}
                      disabled={isSaving}
                    >
                      Zuweisen
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Documents Modal */}
      {selectedAssignment && (
        <DocumentsModal
          assignment={selectedAssignment}
          staffId={staffId}
          onClose={() => setSelectedAssignment(null)}
        />
      )}
    </div>
  );
}

interface DocumentsModalProps {
  assignment: CatalogQualificationAssignment;
  staffId: string;
  onClose: () => void;
}

function DocumentsModal({ assignment, staffId, onClose }: DocumentsModalProps) {
  const [documents, setDocuments] = useState<QualificationDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadDocuments = useCallback(async () => {
    setIsLoading(true);
    try {
      const docs = await getQualificationDocuments(staffId, assignment.id);
      setDocuments(docs);
    } catch (error) {
      console.error("Failed to load documents:", error);
      toast.error("Dokumente konnten nicht geladen werden");
    } finally {
      setIsLoading(false);
    }
  }, [staffId, assignment.id]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    try {
      await uploadQualificationDocument(staffId, assignment.id, file);
      await loadDocuments();
      toast.success("Dokument wurde hochgeladen");
    } catch (error) {
      console.error("Failed to upload document:", error);
      toast.error("Dokument konnte nicht hochgeladen werden");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (docId: string) => {
    try {
      await deleteQualificationDocument(staffId, assignment.id, docId);
      await loadDocuments();
      toast.success("Dokument wurde gelöscht");
    } catch (error) {
      console.error("Failed to delete document:", error);
      toast.error("Dokument konnte nicht gelöscht werden");
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`Nachweise: ${assignment.qualificationName}`}
      size="md"
    >
      <div className="space-y-4">
        <div>
          <label
            className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
            htmlFor="document-upload"
          >
            Neues Dokument hochladen
          </label>
          <input
            id="document-upload"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                handleUpload(file);
              }
            }}
            disabled={isUploading}
            className="block w-full text-sm text-gray-500
              file:mr-4 file:py-2 file:px-4
              file:rounded file:border-0
              file:text-sm file:font-semibold
              file:bg-brand-mist file:text-brand-ink
              hover:file:bg-gray-200 disabled:opacity-50"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Unterstützte Formate: PDF, JPG, PNG (max. 2MB)
          </p>
        </div>

        {isLoading ? (
          <div className="p-8 text-center">
            <p className="text-gray-500 dark:text-gray-400">Wird geladen...</p>
          </div>
        ) : documents.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-10 h-10" />}
            title="Keine Nachweise"
            description="Laden Sie einen Nachweis hoch"
          />
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between p-3 rounded border border-gray-200 dark:border-gray-700"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-50">
                      {doc.filename}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      Hochgeladen am {new Date(doc.uploadedAt).toLocaleDateString("de-DE")}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(doc.id)}
                  className="p-2 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                  aria-label="Löschen"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700">
          <Button type="button" variant="ghost" onClick={onClose}>
            Schließen
          </Button>
        </div>
      </div>
    </Modal>
  );
}

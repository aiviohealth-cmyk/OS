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
import { useTenant } from "@/contexts/TenantContext";
import {
  GraduationCap,
  FileText,
  Trash2,
  Search,
  Building2,
  Lock,
  Info,
  MoreVertical,
} from "lucide-react";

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

export function CatalogQualificationsTab({ staffId }: CatalogQualificationsTabProps) {
  const { activeTenant } = useTenant();
  const tenantBundesland = activeTenant?.bundesland
    ? (BUNDESLAND_LABELS[activeTenant.bundesland] ?? activeTenant.bundesland)
    : null;

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [qualifications, setQualifications] = useState<CatalogQualificationAssignment[]>([]);
  const [catalog, setCatalog] = useState<CatalogQualification[]>([]);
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
      const data = await getCatalogQualifications(activeTenant?.bundesland || undefined);
      setCatalog(data);
    } catch (error) {
      console.error("Failed to load catalog:", error);
    } finally {
      setIsLoading(false);
    }
  }, [activeTenant?.bundesland]);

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
          icon={GraduationCap}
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
                className="relative rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-blue-900/10 transition-colors"
              >
                {/* Full-card clickable area */}
                <button
                  type="button"
                  className="absolute inset-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                  aria-label={`Nachweise für ${assignment.qualificationName} anzeigen`}
                  onClick={() => setSelectedAssignment(assignment)}
                />
                {/* Card content — pointer-events-none so the button above captures clicks */}
                <div className="relative p-4 pr-12 pointer-events-none">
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
                  <div className="text-xs text-blue-500 mt-2">Nachweise anzeigen →</div>
                </div>
                {/* Overflow menu — higher z-index to stay clickable */}
                <button
                  type="button"
                  className="absolute top-3 right-3 z-10 h-8 w-8 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 flex items-center justify-center"
                  aria-label={`${assignment.qualificationName} entfernen`}
                  disabled={isSaving}
                  onClick={() => handleUnassign(assignment.id)}
                >
                  <MoreVertical className="h-4 w-4 text-gray-400" />
                </button>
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
              <p className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Bundesland
              </p>
              <div
                className="bg-gray-50 border border-gray-200 rounded-md px-3 py-2 flex items-center gap-2 cursor-default"
                aria-readonly="true"
              >
                <Building2 className="h-4 w-4 text-gray-500" />
                <span className="text-gray-600 flex-1">{tenantBundesland || "—"}</span>
                <Lock className="h-4 w-4 text-gray-400" />
              </div>
              <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                <Info className="h-3 w-3" />
                Gemäß Organisationsdaten
              </p>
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
              icon={Search}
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
            icon={FileText}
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

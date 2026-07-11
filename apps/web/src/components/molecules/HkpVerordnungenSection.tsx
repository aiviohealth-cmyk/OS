"use client";

import { formatDoctorName } from "@/hooks/useDoctors";
import { type Doctor, useDoctors } from "@/hooks/useDoctors";
import { OraiDatePicker } from "@/components/ui/OraiDatePicker";
import { BackdropOverlay } from "@/components/ui/BackdropOverlay";
import { apiClient } from "@/lib/api/client";
import { useEffect, useState } from "react";

export interface HkpVerordnung {
  id: string;
  patientId: string;
  doctorId: string;
  verordnungsdatum: string;
  icd10Codes: string[];
  laufzeitVon: string;
  laufzeitBis: string;
  leistungsart: string;
  genehmigungStatus: "ausstehend" | "genehmigt" | "abgelehnt";
  genehmigungDatum?: string;
  notizen?: string;
  createdAt: string;
  updatedAt: string;
}

interface HkpVerordnungenSectionProps {
  patientId: string;
}

export function HkpVerordnungenSection({ patientId }: HkpVerordnungenSectionProps) {
  const { doctors, isLoading: doctorsLoading } = useDoctors();
  const [verordnungen, setVerordnungen] = useState<HkpVerordnung[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedVerordnung, setSelectedVerordnung] = useState<HkpVerordnung | null>(null);
  const [isLoadingVerordnungen, setIsLoadingVerordnungen] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [statusDropdownOpen, setStatusDropdownOpen] = useState<string | null>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as HTMLElement;
      if (!target.closest("[data-status-dropdown]")) {
        setStatusDropdownOpen(null);
      }
    }
    if (statusDropdownOpen) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [statusDropdownOpen]);

  const isLoading = doctorsLoading || isLoadingVerordnungen;

  useEffect(() => {
    async function fetchVerordnungen() {
      setIsLoadingVerordnungen(true);
      setFetchError(null);
      try {
        const result = await apiClient.get<{ data: HkpVerordnung[] }>(
          `/api/v1/stammdaten/patients/${patientId}/hkp-verordnungen`
        );
        setVerordnungen(result.data || []);
      } catch {
        setFetchError("Verordnungen konnten nicht geladen werden.");
      } finally {
        setIsLoadingVerordnungen(false);
      }
    }
    fetchVerordnungen();
  }, [patientId]);

  const getDoctorName = (doctorId: string) => {
    const doctor = doctors.find((d) => d.id === doctorId);
    return formatDoctorName(doctor) || "Unbekannt";
  };

  const getStatusColor = (status: HkpVerordnung["genehmigungStatus"]) => {
    switch (status) {
      case "genehmigt":
        return "bg-green-100 text-green-700";
      case "abgelehnt":
        return "bg-red-100 text-red-700";
      default:
        return "bg-yellow-100 text-yellow-700";
    }
  };

  const getStatusLabel = (status: HkpVerordnung["genehmigungStatus"]) => {
    switch (status) {
      case "genehmigt":
        return "Genehmigt";
      case "abgelehnt":
        return "Abgelehnt";
      default:
        return "Ausstehend";
    }
  };

  const handleStatusChange = async (id: string, newStatus: HkpVerordnung["genehmigungStatus"]) => {
    try {
      await apiClient.patch(`/api/v1/stammdaten/patients/${patientId}/hkp-verordnungen/${id}`, {
        genehmigungStatus: newStatus,
      });
      setVerordnungen((prev) =>
        prev.map((v) => (v.id === id ? { ...v, genehmigungStatus: newStatus } : v))
      );
    } catch (error) {
      console.error("Failed to update status:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-8 gap-3">
        <div className="w-10 h-10 rounded-full bg-gray-100 animate-pulse" />
        <p className="text-sm font-medium text-gray-500">Lade Verordnungen...</p>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-red-600">{fetchError}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">HKP-Verordnungen (§37 SGB V)</h3>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 bg-[var(--brand-ink)] text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-[var(--brand-slate)] transition-colors"
        >
          <PlusIcon className="w-3.5 h-3.5" />
          Verordnung
        </button>
      </div>

      {/* List */}
      <div className="divide-y divide-gray-100">
        {verordnungen.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-gray-500">Keine Verordnungen vorhanden</p>
            <p className="text-xs text-gray-400 mt-1">
              Klicken Sie auf "Verordnung hinzufügen" um eine neue Verordnung zu erfassen
            </p>
          </div>
        ) : (
          verordnungen.map((v) => (
            <div key={v.id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 relative">
                    <span className="text-sm font-semibold text-gray-900">
                      {getDoctorName(v.doctorId)}
                    </span>
                    <button
                      type="button"
                      data-status-dropdown
                      onClick={() =>
                        setStatusDropdownOpen(statusDropdownOpen === v.id ? null : v.id)
                      }
                      className={`text-xs font-medium px-2 py-0.5 rounded-full ${getStatusColor(
                        v.genehmigungStatus
                      )} hover:opacity-80 transition-opacity`}
                    >
                      {getStatusLabel(v.genehmigungStatus)}
                    </button>
                    {statusDropdownOpen === v.id && (
                      <div
                        className="absolute right-0 top-6 bg-white border border-gray-200 rounded-lg shadow-lg z-10"
                        data-status-dropdown
                      >
                        <button
                          type="button"
                          onClick={() => {
                            handleStatusChange(v.id, "genehmigt");
                            setStatusDropdownOpen(null);
                          }}
                          className="block w-full text-left px-3 py-1.5 text-xs text-green-700 hover:bg-green-50 rounded-t-lg"
                        >
                          Genehmigt
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleStatusChange(v.id, "abgelehnt");
                            setStatusDropdownOpen(null);
                          }}
                          className="block w-full text-left px-3 py-1.5 text-xs text-red-700 hover:bg-red-50"
                        >
                          Abgelehnt
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleStatusChange(v.id, "ausstehend");
                            setStatusDropdownOpen(null);
                          }}
                          className="block w-full text-left px-3 py-1.5 text-xs text-yellow-700 hover:bg-yellow-50 rounded-b-lg"
                        >
                          Ausstehend
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 space-y-0.5">
                    <p>ICD-10: {v.icd10Codes.join(", ") || "Keine Angabe"}</p>
                    <p>
                      Zeitraum: {new Date(v.laufzeitVon).toLocaleDateString("de-DE")} -{" "}
                      {new Date(v.laufzeitBis).toLocaleDateString("de-DE")}
                    </p>
                    <p>Leistungsart: {v.leistungsart}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedVerordnung(v)}
                  className="text-xs text-[var(--brand-ink)] hover:text-[var(--brand-ink)] font-medium"
                >
                  Bearbeiten
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal for adding/editing */}
      {showModal && (
        <HkpVerordnungModal
          patientId={patientId}
          doctors={doctors}
          onClose={() => setShowModal(false)}
          onSuccess={(newVerordnung) => {
            setVerordnungen((prev) => [...prev, newVerordnung]);
            setShowModal(false);
          }}
        />
      )}
    </div>
  );
}

interface HkpVerordnungModalProps {
  patientId: string;
  doctors: Doctor[];
  onClose: () => void;
  onSuccess: (v: HkpVerordnung) => void;
}

function HkpVerordnungModal({ patientId, doctors, onClose, onSuccess }: HkpVerordnungModalProps) {
  const [formData, setFormData] = useState({
    doctorId: "",
    verordnungsdatum: "",
    icd10Codes: "",
    laufzeitVon: "",
    laufzeitBis: "",
    leistungsart: "behandlungspflege",
    notizen: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const result = await apiClient.post<{ data: HkpVerordnung }>(
        `/api/v1/stammdaten/patients/${patientId}/hkp-verordnungen`,
        {
          doctorId: formData.doctorId,
          verordnungsdatum: formData.verordnungsdatum,
          icd10Codes: formData.icd10Codes
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          laufzeitVon: formData.laufzeitVon,
          laufzeitBis: formData.laufzeitBis,
          leistungsart: formData.leistungsart,
          notizen: formData.notizen,
        }
      );

      onSuccess(result.data);
    } catch (error) {
      console.error("Failed to create verordnung:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 p-4">
      <BackdropOverlay onClick={onClose} />
      <div className="relative z-10 flex items-center justify-center min-h-screen">
        <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
          <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
            <h3 className="text-base font-semibold text-gray-900">Neue HKP-Verordnung</h3>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <CloseIcon className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            <div>
              <label htmlFor="doctor" className="block text-sm font-medium text-gray-700 mb-1">
                Arzt
              </label>
              <select
                id="doctor"
                value={formData.doctorId}
                onChange={(e) => setFormData({ ...formData, doctorId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
                required
              >
                <option value="">Arzt auswählen</option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {formatDoctorName(doctor)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <OraiDatePicker
                label="Verordnungsdatum"
                value={formData.verordnungsdatum ? new Date(formData.verordnungsdatum) : null}
                onChange={(date) =>
                  setFormData({
                    ...formData,
                    verordnungsdatum: date ? date.toISOString().split("T")[0]! : "",
                  })
                }
                placeholder="TT.MM.JJJJJ"
              />
            </div>

            <div>
              <label htmlFor="icd10" className="block text-sm font-medium text-gray-700 mb-1">
                ICD-10 Codes (komma-getrennt)
              </label>
              <input
                id="icd10"
                type="text"
                value={formData.icd10Codes}
                onChange={(e) => setFormData({ ...formData, icd10Codes: e.target.value })}
                placeholder="z.B. I10, E11.9"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <OraiDatePicker
                  label="Zeitraum von"
                  value={formData.laufzeitVon ? new Date(formData.laufzeitVon) : null}
                  onChange={(date) =>
                    setFormData({
                      ...formData,
                      laufzeitVon: date ? date.toISOString().split("T")[0]! : "",
                    })
                  }
                  placeholder="TT.MM.JJJJJ"
                />
              </div>
              <div>
                <OraiDatePicker
                  label="Zeitraum bis"
                  value={formData.laufzeitBis ? new Date(formData.laufzeitBis) : null}
                  onChange={(date) =>
                    setFormData({
                      ...formData,
                      laufzeitBis: date ? date.toISOString().split("T")[0]! : "",
                    })
                  }
                  placeholder="TT.MM.JJJJJ"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="leistungsart"
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Leistungsart
              </label>
              <select
                id="leistungsart"
                value={formData.leistungsart}
                onChange={(e) => setFormData({ ...formData, leistungsart: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
              >
                <option value="behandlungspflege">Behandlungspflege</option>
                <option value="grundpflege">Grundpflege</option>
                <option value="haushaltshilfe">Haushaltshilfe</option>
                <option value="betreuung">Betreuung</option>
              </select>
            </div>

            <div>
              <label htmlFor="notizen" className="block text-sm font-medium text-gray-700 mb-1">
                Notizen
              </label>
              <textarea
                id="notizen"
                value={formData.notizen}
                onChange={(e) => setFormData({ ...formData, notizen: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-gray-100 sticky bottom-0 bg-white">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-lg hover:bg-[var(--brand-slate)] transition-colors disabled:opacity-50"
              >
                {isSubmitting ? "Speichere..." : "Speichern"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Icons
function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      aria-hidden="true"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

"use client";

import { type Doctor, formatDoctorName, useDoctors } from "@/hooks/useDoctors";
import { apiClient } from "@/lib/api/client";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 5V19M5 12H19"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M18 6L6 18M6 6L18 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface DoctorDirectoryResult {
  lanr: string | null;
  bsnr: string | null;
  nachname: string;
  vorname: string | null;
  fachgebiet: string | null;
  praxisName: string | null;
  street: string | null;
  postalCode: string | null;
  city: string | null;
  phone: string | null;
}

interface Props {
  clientId: string;
}

export function ÄrzteSection({ clientId }: Props) {
  const { doctors, isLoading, refetch } = useDoctors();
  const [showModal, setShowModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleEdit = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setShowModal(true);
  };

  const handleAdd = () => {
    setSelectedDoctor(null);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedDoctor(null);
  };

  const handleSaveSuccess = () => {
    refetch();
    handleCloseModal();
  };

  const handleDelete = async (doctorId: string) => {
    setDeleteError(null);
    try {
      await apiClient.delete(`/api/v1/doctors/${doctorId}`);
      refetch();
    } catch {
      setDeleteError("Arzt konnte nicht gelöscht werden. Bitte erneut versuchen.");
    }
  };

  if (isLoading) {
    return <div className="text-sm text-gray-500">Ärzte werden geladen…</div>;
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">Ärzte</h3>
        <button
          type="button"
          onClick={handleAdd}
          className="flex items-center justify-center gap-1.5 bg-[var(--brand-ink)] text-white text-xs font-semibold px-3 py-2 rounded-lg hover:bg-[var(--brand-slate)] transition-colors min-h-[44px] min-w-[44px]"
          aria-label="Arzt hinzufügen"
        >
          <PlusIcon className="w-5 h-5" />
        </button>
      </div>

      {deleteError && <p className="px-4 py-2 text-xs text-red-600 bg-red-50">{deleteError}</p>}

      <div className="divide-y divide-gray-100">
        {doctors.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm text-gray-500">Keine Ärzte eingetragen</p>
            <p className="text-xs text-gray-400 mt-1">
              Klicken Sie auf "Arzt hinzufügen" um einen neuen Arzt zu erfassen
            </p>
          </div>
        ) : (
          doctors.map((doctor) => (
            <div
              key={doctor.id}
              className="px-4 py-3 hover:bg-gray-50 transition-colors flex items-center justify-between"
            >
              <div>
                <div className="text-sm font-medium text-gray-900">{formatDoctorName(doctor)}</div>
                <div className="text-xs text-gray-500 space-y-0.5">
                  {doctor.practiceName && <p>{doctor.practiceName}</p>}
                  {doctor.phone && <p>{doctor.phone}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEdit(doctor)}
                  className="text-xs text-[var(--brand-ink)] hover:text-[var(--brand-ink)] font-medium min-h-[44px] min-w-[44px] flex items-center justify-center p-2"
                  aria-label="Arzt bearbeiten"
                >
                  ✏
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(doctor.id)}
                  className="text-xs text-red-600 hover:text-red-700 font-medium min-h-[44px] min-w-[44px] flex items-center justify-center p-2"
                  aria-label="Arzt löschen"
                >
                  🗑
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal &&
        createPortal(
          <DoctorModal
            patientId={clientId}
            initialData={selectedDoctor}
            onClose={handleCloseModal}
            onSuccess={handleSaveSuccess}
          />,
          document.body
        )}
    </div>
  );
}

interface DoctorModalProps {
  patientId: string;
  initialData: Doctor | null;
  onClose: () => void;
  onSuccess: () => void;
}

function DoctorModal({ patientId, initialData, onClose, onSuccess }: DoctorModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<DoctorDirectoryResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showManualForm, setShowManualForm] = useState(!!initialData);
  const [formData, setFormData] = useState({
    firstName: initialData?.firstName || "",
    lastName: initialData?.lastName || "",
    title: initialData?.title || "",
    fachgebiet: initialData?.fachgebiet || "",
    lanr: initialData?.lanr || "",
    bsnr: initialData?.bsnr || "",
    practiceName: initialData?.practiceName || "",
    street: initialData?.street || "",
    postalCode: initialData?.postalCode || "",
    city: initialData?.city || "",
    phone: initialData?.phone || "",
    email: initialData?.email || "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await apiClient.get<{ results: DoctorDirectoryResult[] }>(
          `/api/v1/doctors/directory/search?q=${encodeURIComponent(searchQuery)}`
        );
        setSearchResults(res.results || []);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectFromDirectory = (result: DoctorDirectoryResult) => {
    setFormData({
      lastName: result.nachname,
      firstName: result.vorname || "",
      fachgebiet: result.fachgebiet || "",
      practiceName: result.praxisName || "",
      street: result.street || "",
      postalCode: result.postalCode || "",
      city: result.city || "",
      phone: result.phone || "",
      lanr: result.lanr || "",
      bsnr: result.bsnr || "",
      title: "",
      email: "",
    });
    setSearchResults([]);
    setSearchQuery("");
    setShowManualForm(true);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const doctorPayload = {
        vorname: formData.firstName,
        nachname: formData.lastName,
        titel: formData.title,
        fachgebiet: formData.fachgebiet,
        lanr: formData.lanr,
        bsnr: formData.bsnr,
        praxisName: formData.practiceName,
        strasse: formData.street,
        plz: formData.postalCode,
        ort: formData.city,
        telefon: formData.phone,
        email: formData.email,
      };

      if (initialData) {
        await apiClient.patch(`/api/v1/doctors/${initialData.id}`, doctorPayload);
      } else {
        const createResult = await apiClient.post<{ data: { id: string } }>(
          "/api/v1/doctors",
          doctorPayload
        );
        const doctorId = createResult.data.id;
        await apiClient.post(`/api/v1/patients/${patientId}/doctors`, {
          doctorId,
          isHausarzt: false,
        });
      }
      onSuccess();
    } catch {
      setSaveError("Speichern fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-lg font-semibold text-gray-900">
            {initialData ? "Arzt bearbeiten" : "Arzt hinzufügen"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {!initialData && !showManualForm && (
            <>
              <div className="mb-6">
                <label
                  className="block text-sm font-medium text-gray-700 mb-2"
                  htmlFor="doctor-search"
                >
                  Arzt suchen
                </label>
                <div className="relative">
                  <input
                    id="doctor-search"
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Name, Ort oder Fachgebiet eingeben..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                  />
                  {isSearching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="animate-spin h-5 w-5 border-2 border-[var(--brand-ink)] border-t-transparent rounded-full" />
                    </div>
                  )}
                </div>

                {searchResults.length > 0 && (
                  <div className="mt-2 border border-gray-200 rounded-lg divide-y divide-gray-100 max-h-60 overflow-y-auto">
                    {searchResults.slice(0, 5).map((result, index) => (
                      <button
                        key={`${result.lanr}-${index}`}
                        type="button"
                        onClick={() => handleSelectFromDirectory(result)}
                        className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors"
                      >
                        <div className="font-medium text-gray-900">
                          {result.vorname} {result.nachname}
                        </div>
                        <div className="text-sm text-gray-600">
                          {result.fachgebiet} {result.praxisName && `| ${result.praxisName}`}
                          {result.city && `| ${result.city}`}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {searchQuery.length >= 2 && searchResults.length === 0 && !isSearching && (
                  <div className="mt-2">
                    <p className="text-sm text-gray-500 mb-3">Keine Ärzte gefunden</p>
                    <button
                      type="button"
                      onClick={() => setShowManualForm(true)}
                      className="text-sm font-medium text-[var(--brand-ink)] border border-[var(--brand-ink)] rounded-lg px-4 py-3 min-h-[44px] hover:bg-gray-50 transition-colors"
                    >
                      Arzt manuell eingeben
                    </button>
                  </div>
                )}
              </div>

              <div className="border-t border-gray-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowManualForm(true)}
                  className="text-sm font-medium text-[var(--brand-ink)] border border-[var(--brand-ink)] rounded-lg px-4 py-3 min-h-[44px] hover:bg-gray-50 transition-colors"
                >
                  Arzt manuell eingeben
                </button>
              </div>
            </>
          )}

          {showManualForm && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    className="block text-sm font-medium text-gray-700 mb-1"
                    htmlFor="firstName"
                  >
                    Vorname
                  </label>
                  <input
                    id="firstName"
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                  />
                </div>
                <div>
                  <label
                    className="block text-sm font-medium text-gray-700 mb-1"
                    htmlFor="lastName"
                  >
                    Nachname *
                  </label>
                  <input
                    id="lastName"
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="title">
                    Titel
                  </label>
                  <input
                    id="title"
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                  />
                </div>
                <div>
                  <label
                    className="block text-sm font-medium text-gray-700 mb-1"
                    htmlFor="fachgebiet"
                  >
                    Fachgebiet
                  </label>
                  <input
                    id="fachgebiet"
                    type="text"
                    value={formData.fachgebiet}
                    onChange={(e) => setFormData({ ...formData, fachgebiet: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                  />
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">
                  Adresse
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      className="block text-sm font-medium text-gray-700 mb-1"
                      htmlFor="street"
                    >
                      Straße
                    </label>
                    <input
                      id="street"
                      type="text"
                      value={formData.street}
                      onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label
                        className="block text-sm font-medium text-gray-700 mb-1"
                        htmlFor="postalCode"
                      >
                        PLZ
                      </label>
                      <input
                        id="postalCode"
                        type="text"
                        value={formData.postalCode}
                        onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                      />
                    </div>
                    <div>
                      <label
                        className="block text-sm font-medium text-gray-700 mb-1"
                        htmlFor="city"
                      >
                        Ort
                      </label>
                      <input
                        id="city"
                        type="text"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">
                  Kontakt
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="phone">
                      Telefon
                    </label>
                    <input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="email">
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">
                  Abrechnung
                </p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="lanr">
                      LANR{" "}
                      <span className="text-gray-500 text-xs font-normal">
                        (Lebenslange Arztnummer)
                      </span>
                    </label>
                    <input
                      id="lanr"
                      type="text"
                      value={formData.lanr}
                      onChange={(e) => setFormData({ ...formData, lanr: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="bsnr">
                      BSNR{" "}
                      <span className="text-gray-500 text-xs font-normal">
                        (Betriebsstättennummer)
                      </span>
                    </label>
                    <input
                      id="bsnr"
                      type="text"
                      value={formData.bsnr}
                      onChange={(e) => setFormData({ ...formData, bsnr: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)]"
                    />
                  </div>
                </div>
              </div>

              {saveError && <p className="text-xs text-red-600 mt-2">{saveError}</p>}
              <p className="text-xs text-gray-500 mb-3">* Pflichtfeld</p>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving || !formData.lastName}
                  className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-lg hover:bg-[var(--brand-slate)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isSaving ? "Speichern..." : "Speichern"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

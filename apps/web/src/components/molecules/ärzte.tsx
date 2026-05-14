"use client";

import { useState } from "react";
import { useDoctors, formatDoctorName, type Doctor } from "@/hooks/useDoctors";

interface Props {
  clientId: string;
}

export function ÄrzteSection({ clientId }: Props) {
  const { doctors, isLoading, createDoctor, updateDoctor, deleteDoctor } = useDoctors();
  const [showModal, setShowModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);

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
          className="flex items-center gap-1.5 bg-blue-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <PlusIcon className="w-3.5 h-3.5" />
          Arzt hinzufügen
        </button>
      </div>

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
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  Bearbeiten
                </button>
                <button
                  type="button"
                  onClick={() => deleteDoctor(doctor.id)}
                  className="text-xs text-red-600 hover:text-red-700 font-medium"
                >
                  Löschen
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <DoctorModal
          clientId={clientId}
          initialData={selectedDoctor}
          onClose={handleCloseModal}
          onSuccess={() => {
            handleCloseModal();
          }}
          createDoctor={createDoctor}
          updateDoctor={updateDoctor}
        />
      )}
    </div>
  );
}

interface DoctorModalProps {
  clientId: string;
  initialData: Doctor | null;
  onClose: () => void;
  onSuccess: () => void;
  createDoctor: (data: any) => Promise<Doctor>;
  updateDoctor: (id: string, data: any) => Promise<Doctor>;
}

function DoctorModal({
  initialData,
  onClose,
  onSuccess,
  createDoctor,
  updateDoctor,
}: DoctorModalProps) {
  const [formData, setFormData] = useState({
    firstName: initialData?.firstName || "",
    lastName: initialData?.lastName || "",
    title: initialData?.title || "",
    practiceName: initialData?.practiceName || "",
    street: initialData?.street || "",
    postalCode: initialData?.postalCode || "",
    city: initialData?.city || "",
    phone: initialData?.phone || "",
    email: initialData?.email || "",
    lanr: initialData?.lanr || "",
    bsnr: initialData?.bsnr || "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (initialData) {
        await updateDoctor(initialData.id, formData);
      } else {
        await createDoctor(formData);
      }
      onSuccess();
    } catch (error) {
      console.error("Failed to save doctor:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
          <h3 className="text-base font-semibold text-gray-900">
            {initialData ? "Arzt bearbeiten" : "Neuen Arzt hinzufügen"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <CloseIcon className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-1">
                Vorname
              </label>
              <input
                id="firstName"
                type="text"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                required
              />
            </div>
            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-1">
                Nachname
              </label>
              <input
                id="lastName"
                type="text"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              Titel (z.B. Dr.)
            </label>
            <input
              id="title"
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          <div>
            <label htmlFor="practiceName" className="block text-sm font-medium text-gray-700 mb-1">
              Praxisname
            </label>
            <input
              id="practiceName"
              type="text"
              value={formData.practiceName}
              onChange={(e) => setFormData({ ...formData, practiceName: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          <div>
            <label htmlFor="street" className="block text-sm font-medium text-gray-700 mb-1">
              Straße
            </label>
            <input
              id="street"
              type="text"
              value={formData.street}
              onChange={(e) => setFormData({ ...formData, street: e.target.value })}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="postalCode" className="block text-sm font-medium text-gray-700 mb-1">
                PLZ
              </label>
              <input
                id="postalCode"
                type="text"
                value={formData.postalCode}
                onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-1">
                Stadt
              </label>
              <input
                id="city"
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                Telefon
              </label>
              <input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                E-Mail
              </label>
              <input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="lanr" className="block text-sm font-medium text-gray-700 mb-1">
                LANR
              </label>
              <input
                id="lanr"
                type="text"
                value={formData.lanr}
                onChange={(e) => setFormData({ ...formData, lanr: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label htmlFor="bsnr" className="block text-sm font-medium text-gray-700 mb-1">
                BSNR
              </label>
              <input
                id="bsnr"
                type="text"
                value={formData.bsnr}
                onChange={(e) => setFormData({ ...formData, bsnr: e.target.value })}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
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
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {isSubmitting ? "Speichere..." : "Speichern"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      aria-label="Hinzufügen"
      role="img"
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
      aria-label="Schließen"
      role="img"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

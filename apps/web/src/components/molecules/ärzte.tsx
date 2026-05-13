"use client";

import { useState } from "react";
import { useDoctors, formatDoctorName, type Doctor } from "@/hooks/useDoctors";
import { apiClient } from "@/lib/api/client";

interface Props {
  clientId: string;
}

export function ÄrzteSection({ clientId }: Props) {
  const { doctors, isLoading, refetch } = useDoctors(clientId);
  const [isEditing, setIsEditing] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const handleEdit = (doctor: Doctor) => {
    setEditingDoctor(doctor);
    setIsEditing(true);
  };

  const handleSave = async (doctorData: Partial<Doctor>) => {
    try {
      const doctorPayload = {
        vorname: doctorData.firstName || "",
        nachname: doctorData.lastName || "",
        titel: doctorData.title,
        fachgebiet: doctorData.fachgebiet,
        lanr: doctorData.lanr,
        bsnr: doctorData.bsnr,
        strasse: doctorData.street,
        plz: doctorData.postalCode,
        ort: doctorData.city,
        telefon: doctorData.phone,
        email: doctorData.email,
      };

      if (editingDoctor) {
        await apiClient.patch(`/api/v1/doctors/${editingDoctor.id}`, doctorPayload);
      } else {
        const createResult = await apiClient.post<{ data: { id: string } }>(
          "/api/v1/doctors",
          doctorPayload
        );
        const doctorId = createResult.data.id;
        await apiClient.post(`/api/v1/patients/${clientId}/doctors`, {
          doctorId,
          isHausarzt: true,
        });
      }
      await refetch();
      setIsEditing(false);
      setEditingDoctor(null);
      setIsAdding(false);
    } catch (error) {
      console.error("Failed to save doctor:", error);
      alert("Speichern fehlgeschlagen");
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditingDoctor(null);
    setIsAdding(false);
  };

  if (isLoading) {
    return <div className="text-sm text-gray-500">Ärzte werden geladen…</div>;
  }

  if (!doctors.length && !isAdding) {
    return (
      <div className="space-y-3">
        <div className="text-sm text-gray-500">Keine Ärzte eingetragen</div>
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
        >
          <PlusIcon className="w-3.5 h-3.5" />
          Arzt hinzufügen
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!isAdding && (
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
        >
          <PlusIcon className="w-3.5 h-3.5" />
          Arzt hinzufügen
        </button>
      )}

      {isAdding && <DoctorForm doctor={null} onSave={handleSave} onCancel={handleCancel} />}

      <ul className="space-y-3">
        {doctors.map((doctor) => (
          <li key={doctor.id} className="text-sm text-gray-900">
            {isEditing && editingDoctor?.id === doctor.id ? (
              <DoctorForm doctor={doctor} onSave={handleSave} onCancel={handleCancel} />
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="font-medium">{formatDoctorName(doctor)}</span>
                  {doctor.fachgebiet && (
                    <span className="text-gray-500 ml-1">– {doctor.fachgebiet}</span>
                  )}
                  {doctor.lanr && <span className="text-gray-500 ml-1">(LANR: {doctor.lanr})</span>}
                </div>
                <button
                  type="button"
                  onClick={() => handleEdit(doctor)}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  Bearbeiten
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function DoctorForm({
  doctor,
  onSave,
  onCancel,
}: { doctor: Doctor | null; onSave: (data: Partial<Doctor>) => void; onCancel: () => void }) {
  const [formData, setFormData] = useState({
    firstName: doctor?.firstName || "",
    lastName: doctor?.lastName || "",
    title: doctor?.title || "",
    fachgebiet: doctor?.fachgebiet || "",
    lanr: doctor?.lanr || "",
    bsnr: doctor?.bsnr || "",
    street: doctor?.street || "",
    postalCode: doctor?.postalCode || "",
    city: doctor?.city || "",
    phone: doctor?.phone || "",
    email: doctor?.email || "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 p-3 bg-gray-50 border border-gray-200 rounded"
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="arzt-vorname" className="block text-xs text-gray-500 mb-1">
            Vorname
          </label>
          <input
            id="arzt-vorname"
            type="text"
            value={formData.firstName}
            onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            required
          />
        </div>
        <div>
          <label htmlFor="arzt-nachname" className="block text-xs text-gray-500 mb-1">
            Nachname
          </label>
          <input
            id="arzt-nachname"
            type="text"
            value={formData.lastName}
            onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            required
          />
        </div>
        <div>
          <label htmlFor="arzt-titel" className="block text-xs text-gray-500 mb-1">
            Titel (optional)
          </label>
          <input
            id="arzt-titel"
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="Dr. med."
          />
        </div>
        <div>
          <label htmlFor="arzt-fachgebiet" className="block text-xs text-gray-500 mb-1">
            Fachgebiet
          </label>
          <input
            id="arzt-fachgebiet"
            type="text"
            value={formData.fachgebiet}
            onChange={(e) => setFormData({ ...formData, fachgebiet: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="Allgemeinmedizin"
          />
        </div>
        <div>
          <label htmlFor="arzt-lanr" className="block text-xs text-gray-500 mb-1">
            LANR
          </label>
          <input
            id="arzt-lanr"
            type="text"
            value={formData.lanr}
            onChange={(e) => setFormData({ ...formData, lanr: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
        <div>
          <label htmlFor="arzt-bsnr" className="block text-xs text-gray-500 mb-1">
            BSNR
          </label>
          <input
            id="arzt-bsnr"
            type="text"
            value={formData.bsnr}
            onChange={(e) => setFormData({ ...formData, bsnr: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
        <div className="col-span-2">
          <label htmlFor="arzt-strasse" className="block text-xs text-gray-500 mb-1">
            Adresse
          </label>
          <div className="grid grid-cols-3 gap-2">
            <input
              id="arzt-strasse"
              type="text"
              value={formData.street}
              onChange={(e) => setFormData({ ...formData, street: e.target.value })}
              className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="Straße"
            />
            <input
              type="text"
              value={formData.postalCode}
              onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
              className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="PLZ"
            />
            <input
              type="text"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="Stadt"
            />
          </div>
        </div>
        <div>
          <label htmlFor="arzt-telefon" className="block text-xs text-gray-500 mb-1">
            Telefon
          </label>
          <input
            id="arzt-telefon"
            type="tel"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
        <div>
          <label htmlFor="arzt-email" className="block text-xs text-gray-500 mb-1">
            E-Mail
          </label>
          <input
            id="arzt-email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-2 py-1.5 bg-white border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
      </div>
      <div className="flex items-center gap-2 pt-2">
        <button
          type="submit"
          className="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded hover:bg-blue-700"
        >
          Speichern
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 bg-gray-200 text-gray-700 text-xs font-semibold rounded hover:bg-gray-300"
        >
          Abbrechen
        </button>
      </div>
    </form>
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
      aria-hidden="true"
    >
      <path d="M12 5v14M5 12h14" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

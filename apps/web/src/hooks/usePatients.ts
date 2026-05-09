"use client";

import { useState } from "react";

export interface Patient {
  id: string;
  name: string;
  dateOfBirth: string;
  address: string;
  phone?: string;
  insurance?: string;
  careLevel?: "Stufe 1" | "Stufe 2" | "Stufe 3" | "Stufe 4" | "Stufe 5";
  primaryConditions?: string[];
  notes?: string;
  updatedAt: Date;
}

export interface PatientDetail extends Patient {
  medicalHistory: string;
  medications: string[];
  emergencyContact: {
    name: string;
    phone: string;
    relationship: string;
  };
  carePlan: {
    goals: string[];
    services: string[];
    frequency: string;
  };
}

export function usePatient(id: string) {
  const { data, error } = useSWR(`/api/patients/${id}`, fetcher);
  return {
    patient: data,
    isLoading: !error && !data,
    error,
  };
}

export function useCreatePatient() {
  const mutation = useSWRMutation('/api/patients', postFetcher);
  return {
    createPatient: mutation.trigger,
    isMutating: mutation.isMutating,
    error: mutation.error,
  };
}

export function useKostentraeger() {
  const { data, error } = useSWR('/api/kostentraeger', fetcher);
  return {
    kostentraeger: data,
    isLoading: !error && !data,
    error,
  };
}

export const pflegeGradLabel: Record<string, string> = {
  'Stufe 1': 'Pflegegrad 1',
  'Stufe 2': 'Pflegegrad 2',
  'Stufe 3': 'Pflegegrad 3',
  'Stufe 4': 'Pflegegrad 4',
  'Stufe 5': 'Pflegegrad 5',
};

const mockPatients: Patient[] = [
  {
    id: "1",
    name: "Maria Schmidt",
    dateOfBirth: "1938-05-12",
    address: "Hauptstraße 42, 10115 Berlin",
    phone: "030-123456",
    insurance: "AOK Berlin",
    careLevel: "Stufe 3",
    primaryConditions: ["Hypertonie", "Diabetes Typ 2"],
    notes: "Benötigt Unterstützung bei Mobilisation",
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
  },
  {
    id: "2",
    name: "Hans Mueller",
    dateOfBirth: "1945-08-23",
    address: "Königstraße 15, 10115 Berlin",
    phone: "030-654321",
    insurance: "Techniker Krankenkasse",
    careLevel: "Stufe 2",
    primaryConditions: ["Arthrose"],
    notes: "Magensensibel - nur bestimmte Lebensmittel",
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
  },
  {
    id: "3",
    name: "Grete Hoffman",
    dateOfBirth: "1952-03-09",
    address: "Alexanderplatz 8, 10178 Berlin",
    phone: "030-789012",
    insurance: "Barmer",
    careLevel: "Stufe 4",
    primaryConditions: ["Demenz", "Inkontinenz", "Immobilität"],
    notes: "Rund-um-Uhr-Betreuung notwendig",
    updatedAt: new Date(),
  },
];

export function usePatients(search?: string) {
  const [data] = useState<Patient[]>(mockPatients);
  const isLoading = false;
  const error: Error | null = null;

  const searchPatients = (query: string) => {
    const q = query.toLowerCase();
    return data.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.insurance?.toLowerCase().includes(q)
    );
  };

  const filteredPatients = search ? searchPatients(search) : data;

  // Placeholder implementations for required exports
  const useCreatePatient = () => {};
  const useKostentraeger = () => {};
  const usePatient = () => {};
  const pflegeGradLabel = {};
  const PatientDetail = {};

  return {
    patients: data,
    filteredPatients,
    isLoading,
    error,
    searchPatients,
    useCreatePatient,
    useKostentraeger,
    usePatient,
    pflegeGradLabel,
    PatientDetail,
  };
}

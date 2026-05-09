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

export interface Kostentraeger {
  id: string;
  name: string;
}

export interface PatientDetail extends Patient {
  firstName?: string;
  lastName?: string;
  gender?: "male" | "female" | "other";
  email?: string;
  street?: string;
  houseNumber?: string;
  postalCode?: string;
  city?: string;
  pflegeGrad?: string;
  pflegeGradSince?: string;
  versichertenNummer?: string;
  status?: "active" | "inactive" | "deceased";
  hausarztName?: string;
  hausarztAdresse?: string;
  hausarztTelefon?: string;
  hausarztFax?: string;
  lanr?: string;
  vertreterTyp?: string;
  rechtlicherVertreterName?: string;
  rechtlicherVertreterTelefon?: string;
  bevollmaechtigterName?: string;
  bevollmaechtigterTelefon?: string;
  betreuungsbeschlussReferenz?: string;
  naechsterAngehoerigeName?: string;
  kostentraegerTyp?: string;
  kassengruppe?: string;
  genehmigungsNummer?: string;
  genehmigteStundenProWoche?: number;
  zuzahlungsbefreiung?: boolean;
  zuzahlungsbefreiungBis?: string;
  versichertenGruppenSchluessel?: string;
  bewertungsinstanz?: string;
  medicalHistory: string;
  medications: string[];
  emergencyContact?: {
    name: string;
    phone: string;
    relationship: string;
  };
  carePlan?: {
    goals: string[];
    services: string[];
    frequency: string;
  };
  icdCodes?: Array<{ code: string; bezeichnung: string; typ: "haupt" | "neben"; datum: string }>;
  allergien?: Array<{
    allergen: string;
    schweregrad: "mild" | "moderat" | "schwer";
    reaktion: string;
  }>;
  kontraindikationen?: string;
  medikamente?: Array<{ name: string; wirkstoff: string; dosis: string; einnahme: string }>;
  schluckstoerung?: boolean;
  hilfsmittel?: Array<{ bezeichnung: string; hilfsmittelnummer: string }>;
  patientenverfuegungVorhanden?: boolean;
  ernaehrungsform?: string;
  mobilitaet?: string;
  hygienebedarf?: string;
  kommunikation?: string;
  kognitiverStatus?: string;
  sturzrisiko?: string;
  dekubitusrisiko?: string;
  vorsorgevollmachtDatum?: string;
  patientenverfuegungDatum?: string;
  betreuungsgerichtBez?: string;
  betreuungsgerichtAz?: string;
}

export function usePatient(_id: string) {
  return {
    patient: undefined as PatientDetail | undefined,
    isLoading: false,
    error: null as Error | null,
    update: (_data: Partial<Patient>) => Promise.resolve(undefined as Patient | undefined),
  };
}

export function useCreatePatient() {
  return {
    create: (_data: Record<string, unknown>) => Promise.resolve(undefined as Patient | undefined),
    isPending: false,
    error: null as Error | null,
  };
}

export function useKostentraeger() {
  return {
    kostentraeger: [] as Kostentraeger[],
    isLoading: false,
    error: null as Error | null,
  };
}

const PFLEGEGRAD_LABELS: Record<string, string> = {
  "Stufe 1": "Pflegegrad 1",
  "Stufe 2": "Pflegegrad 2",
  "Stufe 3": "Pflegegrad 3",
  "Stufe 4": "Pflegegrad 4",
  "Stufe 5": "Pflegegrad 5",
  pg0: "Pflegegrad 0",
  pg1: "Pflegegrad 1",
  pg2: "Pflegegrad 2",
  pg3: "Pflegegrad 3",
  pg4: "Pflegegrad 4",
  pg5: "Pflegegrad 5",
};

export function pflegeGradLabel(pg: string): string {
  return PFLEGEGRAD_LABELS[pg] ?? pg;
}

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

  return {
    patients: data,
    filteredPatients,
    isLoading,
    error,
    searchPatients,
  };
}

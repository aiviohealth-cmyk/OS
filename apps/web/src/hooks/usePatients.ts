"use client";

<<<<<<< HEAD
import { useState, useEffect, useCallback } from "react";
import { apiClient } from "@/lib/api/client";
=======
import { useState } from "react";
>>>>>>> develop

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

<<<<<<< HEAD
export interface PatientDetail {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender?: "male" | "female" | "other";
  pflegeGrad: "pg0" | "pg1" | "pg2" | "pg3" | "pg4" | "pg5";
  pflegeGradSince?: string;
  kostentraegerId?: string;
  versichertenNummer?: string;
  street: string;
  houseNumber: string;
  postalCode: string;
  city: string;
  phone?: string;
  email?: string;
  emergencyContact?: {
    name?: string;
    phone?: string;
    relationship?: string;
  };
  notes?: string;
  status: "active" | "inactive" | "deceased";
  lat?: number;
  lng?: number;
  consentGivenAt?: string;
  // Hausarzt-Block (SGB V §37)
  hausarztName?: string | null;
  hausarztAdresse?: string | null;
  hausarztTelefon?: string | null;
  hausarztFax?: string | null;
  lanr?: string | null;
  // Rechtliche Vertretung
  rechtlicherVertreterName?: string | null;
  rechtlicherVertreterTelefon?: string | null;
  vertreterTyp?: "betreuer" | "vorsorgevollmacht" | "elternteil" | "keine" | null;
  bevollmaechtigterName?: string | null;
  bevollmaechtigterTelefon?: string | null;
  betreuungsbeschlussReferenz?: string | null;
  // Abrechnung / Versicherung
  kostentraegerTyp?: "gkv" | "pkv" | "beihilfe" | "selbstzahler" | null;
  kassengruppe?: "aok" | "bkk" | "ersatzkasse" | "ikk" | "sonstige" | null;
  zuzahlungsbefreiung?: boolean;
  zuzahlungsbefreiungBis?: string | null;
  genehmigungsNummer?: string | null;
  genehmigteStundenProWoche?: string | null;
  // Identität / DSGVO (DTA §302)
  versichertenGruppenSchluessel?: string | null;
  bewertungsinstanz?: string | null;
  // MDK QPR Ambulant — Diagnosen & Medizin (GRAAAAAA-1040)
  icdCodes?: { code: string; bezeichnung: string; datum?: string; typ: "haupt" | "neben" }[] | null;
  allergien?:
    | { allergen: string; schweregrad: "mild" | "moderat" | "schwer"; reaktion: string }[]
    | null;
  kontraindikationen?: string | null;
  medikamente?: { name: string; wirkstoff?: string; dosis: string; einnahme: string }[] | null;
  // MDK QPR Ambulant — Pflegesituation / Versorgungslage
  mobilitaet?: "selbststaendig" | "eingeschraenkt" | "abhaengig" | "bettlaegerig" | null;
  hilfsmittel?: { bezeichnung: string; hilfsmittelnummer?: string }[] | null;
  hygienebedarf?:
    | "keine_besonderheiten"
    | "kontaktisolation"
    | "troepfchenisolation"
    | "vollschutz"
    | null;
  ernaehrungsform?: "normal" | "sonde" | "partiell" | "parenteral" | null;
  schluckstoerung?: boolean | null;
  kommunikation?: "uneingeschraenkt" | "eingeschraenkt" | "nonverbal" | null;
  kognitiverStatus?:
    | "orientiert"
    | "leicht_eingeschraenkt"
    | "mittel_eingeschraenkt"
    | "schwer_eingeschraenkt"
    | null;
  sturzrisiko?: "niedrig" | "mittel" | "hoch" | null;
  dekubitusrisiko?: "kein" | "niedrig" | "mittel" | "hoch" | null;
  // MDK QPR Ambulant — Erweiterte Rechtliche Vertretung
  vorsorgevollmachtDatum?: string | null;
  patientenverfuegungVorhanden?: boolean | null;
  patientenverfuegungDatum?: string | null;
  betreuungsgerichtBez?: string | null;
  betreuungsgerichtAz?: string | null;
  naechsterAngehoerigeName?: string | null;
  createdAt: string;
  updatedAt: string;
}

const PFLEGEGRAD_LABELS: Record<string, string> = {
  pg0: "PG 0 (Beantragt)",
  pg1: "Pflegegrad 1",
  pg2: "Pflegegrad 2",
  pg3: "Pflegegrad 3",
  pg4: "Pflegegrad 4",
  pg5: "Pflegegrad 5",
};

const PFLEGEGRAD_TO_STUFE: Record<string, Patient["careLevel"]> = {
  pg1: "Stufe 1",
  pg2: "Stufe 2",
  pg3: "Stufe 3",
  pg4: "Stufe 4",
  pg5: "Stufe 5",
};

function toPatient(d: PatientDetail): Patient {
  return {
    id: d.id,
    name: `${d.firstName} ${d.lastName}`,
    dateOfBirth: d.dateOfBirth,
    address: `${d.street} ${d.houseNumber}, ${d.postalCode} ${d.city}`,
    phone: d.phone,
    careLevel: PFLEGEGRAD_TO_STUFE[d.pflegeGrad],
    notes: d.notes,
    updatedAt: new Date(d.updatedAt),
  };
}

export function pflegeGradLabel(pg: string): string {
  return PFLEGEGRAD_LABELS[pg] ?? pg;
}

export function usePatients(search?: string) {
  const [data, setData] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (search) params.set("search", search);
      const res = await apiClient.get<{ data: PatientDetail[] }>(`/api/v1/patients?${params}`);
      setData(res.data.map(toPatient));
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Fehler beim Laden"));
    } finally {
      setIsLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);
=======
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
>>>>>>> develop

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
<<<<<<< HEAD
    reload: load,
  };
}

export function usePatient(id: string) {
  const [patient, setPatient] = useState<PatientDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<{ data: PatientDetail }>(`/api/v1/patients/${id}`);
      setPatient(res.data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Patient nicht gefunden"));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const update = useCallback(
    async (data: Partial<PatientDetail>) => {
      const res = await apiClient.patch<{ data: PatientDetail }>(`/api/v1/patients/${id}`, data);
      setPatient(res.data);
      return res.data;
    },
    [id]
  );

  return { patient, isLoading, error, reload: load, update };
}

export function useCreatePatient() {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const create = useCallback(async (data: Record<string, unknown>) => {
    setIsPending(true);
    setError(null);
    try {
      const res = await apiClient.post<{ data: PatientDetail }>("/api/v1/patients", data);
      return res.data;
    } catch (err) {
      const e = err instanceof Error ? err : new Error("Fehler beim Anlegen");
      setError(e);
      throw e;
    } finally {
      setIsPending(false);
    }
  }, []);

  return { create, isPending, error };
}

export interface Kostentraeger {
  id: string;
  name: string;
  ikNummer?: string;
  type?: string;
}

export function useKostentraeger() {
  const [data, setData] = useState<Kostentraeger[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<{ data: Kostentraeger[] }>(
        "/api/v1/kostentraeger?limit=200&active=true"
      );
      setData(res.data);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Fehler beim Laden"));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { kostentraeger: data, isLoading, error };
}
=======
  };
}
>>>>>>> develop

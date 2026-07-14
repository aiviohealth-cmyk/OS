"use client";

import { apiClient } from "@/lib/api/client";
import { useCallback, useEffect, useState } from "react";

export interface Doctor {
  id: string;
  firstName: string;
  lastName: string;
  title?: string;
  fachgebiet?: string;
  lanr?: string;
  bsnr?: string;
  practiceName?: string;
  street?: string;
  postalCode?: string;
  city?: string;
  phone?: string;
  email?: string;
  createdAt: string;
  updatedAt: string;
  syncStatus?: "in_sync" | "out_of_sync" | "not_found";
}

function mapDoctor(d: any): Doctor {
  return {
    id: d.id,
    firstName: d.firstName ?? d.vorname ?? "",
    lastName: d.lastName ?? d.nachname ?? "",
    title: d.title ?? d.titel ?? undefined,
    fachgebiet: d.fachgebiet ?? undefined,
    lanr: d.lanr ?? undefined,
    bsnr: d.bsnr ?? undefined,
    practiceName: d.practiceName ?? d.praxisName ?? undefined,
    street: d.street ?? d.strasse ?? undefined,
    postalCode: d.postalCode ?? d.plz ?? undefined,
    city: d.city ?? d.ort ?? undefined,
    phone: d.phone ?? d.telefon ?? undefined,
    email: d.email ?? undefined,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
    syncStatus: d.syncStatus,
  };
}

export interface DoctorInput {
  firstName: string;
  lastName: string;
  title?: string;
  practiceName?: string;
  fachgebiet?: string;
  lanr?: string;
  bsnr?: string;
  street?: string;
  postalCode?: string;
  city?: string;
  phone?: string;
  email?: string;
}

export function useDoctors(patientId?: string) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchDoctors = useCallback(async () => {
    setIsLoading(true);
    try {
      const url = patientId ? `/api/v1/doctors?patientId=${patientId}` : "/api/v1/doctors";
      const data = await apiClient.get<{ data?: any[] }>(url);
      setDoctors((data.data || []).map(mapDoctor));
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch doctors"));
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const createDoctor = useCallback(
    async (input: DoctorInput): Promise<Doctor> => {
      const payload = {
        vorname: input.firstName,
        nachname: input.lastName,
        titel: input.title,
        praxisname: input.practiceName,
        fachgebiet: input.fachgebiet,
        lanr: input.lanr,
        bsnr: input.bsnr,
        strasse: input.street,
        plz: input.postalCode,
        ort: input.city,
        telefon: input.phone,
        email: input.email,
      };
      const result = await apiClient.post<{ data: Doctor }>("/api/v1/doctors", payload);
      await fetchDoctors();
      return result.data;
    },
    [fetchDoctors]
  );

  const updateDoctor = useCallback(
    async (id: string, input: Partial<DoctorInput>): Promise<Doctor> => {
      const payload = {
        ...(input.firstName !== undefined && { vorname: input.firstName }),
        ...(input.lastName !== undefined && { nachname: input.lastName }),
        ...(input.title !== undefined && { titel: input.title }),
        ...(input.practiceName !== undefined && {
          praxisname: input.practiceName,
        }),
        ...(input.fachgebiet !== undefined && { fachgebiet: input.fachgebiet }),
        ...(input.lanr !== undefined && { lanr: input.lanr }),
        ...(input.bsnr !== undefined && { bsnr: input.bsnr }),
        ...(input.street !== undefined && { strasse: input.street }),
        ...(input.postalCode !== undefined && { plz: input.postalCode }),
        ...(input.city !== undefined && { ort: input.city }),
        ...(input.phone !== undefined && { telefon: input.phone }),
        ...(input.email !== undefined && { email: input.email }),
      };
      const result = await apiClient.patch<{ data: Doctor }>(`/api/v1/doctors/${id}`, payload);
      await fetchDoctors();
      return result.data;
    },
    [fetchDoctors]
  );

  const deleteDoctor = useCallback(
    async (id: string): Promise<void> => {
      await apiClient.delete(`/api/v1/doctors/${id}`);
      await fetchDoctors();
    },
    [fetchDoctors]
  );

  const refetch = () => {
    fetchDoctors();
  };

  return {
    doctors,
    isLoading,
    error,
    refetch,
    createDoctor,
    updateDoctor,
    deleteDoctor,
  };
}

export function formatDoctorName(
  doctor?: { firstName?: string; lastName?: string; title?: string } | null
): string {
  if (!doctor) return "";
  const parts = [doctor.title, doctor.firstName, doctor.lastName].filter(Boolean);
  return parts.join(" ");
}

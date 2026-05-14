"use client";

import { useState, useEffect, useCallback } from "react";
import { apiClient } from "@/lib/api/client";

export interface Doctor {
  id: string;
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
  createdAt: string;
  updatedAt: string;
}

export function useDoctors(patientId?: string) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchDoctors = useCallback(async () => {
    setIsLoading(true);
    try {
      const endpoint = patientId ? `/api/v1/patients/${patientId}/doctors` : "/api/v1/doctors";
      const data = await apiClient.get<{ data?: Doctor[] }>(endpoint);
      setDoctors(data.data || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch doctors"));
    } finally {
      setIsLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const createDoctor = async (doctorData: Omit<Doctor, "id" | "createdAt" | "updatedAt">) => {
    const result = await apiClient.post<{ data: Doctor }>("/api/v1/doctors", doctorData);
    setDoctors((prev) => [...prev, result.data]);
    return result.data;
  };

  const updateDoctor = async (
    id: string,
    doctorData: Partial<Omit<Doctor, "id" | "createdAt" | "updatedAt">>
  ) => {
    const result = await apiClient.patch<{ data: Doctor }>(`/api/v1/doctors/${id}`, doctorData);
    setDoctors((prev) => prev.map((d) => (d.id === id ? { ...d, ...result.data } : d)));
    return result.data;
  };

  const deleteDoctor = async (id: string) => {
    await apiClient.delete(`/api/v1/doctors/${id}`);
    setDoctors((prev) => prev.filter((d) => d.id !== id));
  };

  return { doctors, isLoading, error, createDoctor, updateDoctor, deleteDoctor };
}

export function formatDoctorName(
  doctor?: { firstName?: string; lastName?: string; title?: string } | null
): string {
  if (!doctor) return "";
  const parts = [doctor.title, doctor.firstName, doctor.lastName].filter(Boolean);
  return parts.join(" ");
}

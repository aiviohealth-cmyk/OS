"use client";

import { useState, useEffect, useCallback } from "react";
import { apiClient } from "@/lib/api/client";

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
}

export function useDoctors() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchDoctors = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.get<{ data?: Doctor[] }>("/api/v1/doctors");
      setDoctors(data.data || []);
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Failed to fetch doctors"));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDoctors();
  }, [fetchDoctors]);

  const refetch = () => {
    fetchDoctors();
  };

  return { doctors, isLoading, error, refetch };
}

export function formatDoctorName(
  doctor?: { firstName?: string; lastName?: string; title?: string } | null
): string {
  if (!doctor) return "";
  const parts = [doctor.title, doctor.firstName, doctor.lastName].filter(Boolean);
  return parts.join(" ");
}

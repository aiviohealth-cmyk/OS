"use client";

import { useQuery } from "@tanstack/react-query";
import {
  getPflegebudgetSummary,
  getLeistungsplanungen,
  getVertraegeSummary,
  getLnwStatus,
  type PflegebudgetSummary,
  type VertragSummary,
  type LnwStatus,
} from "@/lib/api/leistungsplanung";

export function usePflegebudgetSummary(patientId: string, year: number, month: number) {
  return useQuery<PflegebudgetSummary>({
    queryKey: ["leistungsplanung", "budget", patientId, year, month],
    queryFn: () => getPflegebudgetSummary(patientId, year, month),
    enabled: !!patientId,
    retry: false,
  });
}

export function useLeistungsplanungen(patientId: string) {
  return useQuery({
    queryKey: ["leistungsplanung", "list", patientId],
    queryFn: () => getLeistungsplanungen(patientId),
    enabled: !!patientId,
    retry: false,
  });
}

export function useVertraegeSummary(patientId: string) {
  return useQuery<VertragSummary[]>({
    queryKey: ["leistungsplanung", "vertraege", patientId],
    queryFn: () => getVertraegeSummary(patientId),
    enabled: !!patientId,
    retry: false,
  });
}

export function useLnwStatus(patientId: string, year?: number, month?: number) {
  return useQuery<LnwStatus[]>({
    queryKey: ["leistungsplanung", "lnw", patientId, year, month],
    queryFn: () => getLnwStatus(patientId, year, month),
    enabled: !!patientId,
    retry: false,
  });
}

"use client";

import {
  type AddUnverplanteLeistungInput,
  type CreateCarePlanInput,
  type LiveBudget,
  type LnwStatus,
  type LpBlock,
  type PflegebudgetSummary,
  type SisAssessmentListItem,
  type UnverplanteLeistung,
  type VertragSummary,
  addUnverplanteLeistung,
  createCarePlan,
  getLeistungsplanungen,
  getLiveBudget,
  getLnwStatus,
  getLpBlocks,
  getPflegebudgetSummary,
  getSisAssessments,
  getUnverplanteLeistungen,
  getVertraegeSummary,
  removeUnverplanteLeistung,
  updateUnverplanteLeistung,
} from "@/lib/api/leistungsplanung";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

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

// ─── Unverplante Leistungen ───────────────────────────────────────────────────

export function useUnverplanteLeistungen(patientId: string, planId: string) {
  return useQuery<UnverplanteLeistung[]>({
    queryKey: ["unverplante", patientId, planId],
    queryFn: () => getUnverplanteLeistungen(patientId, planId),
    enabled: !!patientId && !!planId,
    retry: false,
  });
}

export function useAddUnverplanteLeistung(patientId: string, planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AddUnverplanteLeistungInput) =>
      addUnverplanteLeistung(patientId, planId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["unverplante", patientId, planId] });
      qc.invalidateQueries({ queryKey: ["live-budget", patientId, planId] });
    },
  });
}

export function useRemoveUnverplanteLeistung(patientId: string, planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => removeUnverplanteLeistung(patientId, planId, id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["unverplante", patientId, planId] });
      qc.invalidateQueries({ queryKey: ["live-budget", patientId, planId] });
    },
  });
}

export function useUpdateUnverplanteLeistung(patientId: string, planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<AddUnverplanteLeistungInput> }) =>
      updateUnverplanteLeistung(patientId, planId, id, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["unverplante", patientId, planId] });
      qc.invalidateQueries({ queryKey: ["live-budget", patientId, planId] });
    },
  });
}

export function useLiveBudget(patientId: string, planId: string) {
  return useQuery<LiveBudget>({
    queryKey: ["live-budget", patientId, planId],
    queryFn: () => getLiveBudget(patientId, planId),
    enabled: !!patientId && !!planId,
    retry: false,
    refetchInterval: false,
  });
}

export function useLpBlocks(patientId: string, planId: string) {
  return useQuery<LpBlock[]>({
    queryKey: ["lp-blocks", patientId, planId],
    queryFn: () => getLpBlocks(patientId, planId),
    enabled: !!patientId && !!planId,
    retry: false,
  });
}

// ─── Create Care Plan ─────────────────────────────────────────────────────────

export function useCreateCarePlan(patientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCarePlanInput) => createCarePlan(patientId, input),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: ["leistungsplanung", "list", patientId],
      });
    },
  });
}

export function useSisAssessments(patientId: string) {
  return useQuery<SisAssessmentListItem[]>({
    queryKey: ["sis-assessments", patientId],
    queryFn: () => getSisAssessments(patientId),
    enabled: !!patientId,
    retry: false,
  });
}

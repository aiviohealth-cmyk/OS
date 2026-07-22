"use client";

import {
  type AddUnverplanteLeistungInput,
  type AddPositionInput,
  type CreateCarePlanInput,
  type CreateEinsatzInput,
  type CreateKvInput,
  type KlientenBudget,
  type KlientenEinsatz,
  type KlientenLpResponse,
  type KlientenPosition,
  type KvResponse,
  type LiveBudget,
  type LnwStatus,
  type LpBlock,
  type PflegebudgetSummary,
  type SisAssessmentListItem,
  type UnverplanteLeistung,
  type UpdateEinsatzInput,
  type UpdateLpStatusInput,
  type UpdatePositionInput,
  type VertragSummary,
  addUnverplanteLeistung,
  addPosition,
  cloneKlientenEinsatz,
  createCarePlan,
  createKlientenEinsatz,
  createKostenvoranschlag,
  createKv,
  createPflegevertrag,
  deleteKlientenEinsatz,
  deletePosition,
  getKlientenBudgets,
  getKlientenLeistungsplanung,
  getKostenvoranschlaege,
  getLeistungsplanungen,
  getLiveBudget,
  getLnwStatus,
  getLpBlocks,
  getPflegebudgetSummary,
  getSisAssessments,
  getUnverplanteLeistungen,
  getVertraegeSummary,
  removeUnverplanteLeistung,
  updateKlientenEinsatz,
  updateLpStatus,
  updatePosition,
  updateUnverplanteLeistung,
  uploadSignature,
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

// ─── KV / Signatur / Pflegevertrag ──────────────────────────────────────────

export function useCreateKv(patientId: string, planId: string) {
  const qc = useQueryClient();
  return useMutation<KvResponse, Error, CreateKvInput>({
    mutationFn: (input: CreateKvInput) => createKv(patientId, planId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leistungsplanung", "list", patientId] });
    },
  });
}

export function useCreatePflegevertrag(patientId: string, planId: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, void>({
    mutationFn: () => createPflegevertrag(patientId, planId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leistungsplanung", "list", patientId] });
    },
  });
}

export function useUploadSignature(patientId: string, planId: string) {
  const qc = useQueryClient();
  return useMutation<void, Error, void>({
    mutationFn: () => uploadSignature(patientId, planId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leistungsplanung", "list", patientId] });
    },
  });
}

export function useUpdateLpStatus(patientId: string, planId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateLpStatusInput) => updateLpStatus(patientId, planId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leistungsplanung", "list", patientId] });
    },
  });
}

// ─── Klienten Leistungsplanung Hooks (new API) ────────────────────────────────

export function useKlientenLeistungsplanung(patientId: string) {
  return useQuery<KlientenLpResponse>({
    queryKey: ["klienten-leistungsplanung", patientId],
    queryFn: () => getKlientenLeistungsplanung(patientId),
    enabled: !!patientId,
    retry: false,
  });
}

export function useCreateKlientenEinsatz(patientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateEinsatzInput) => createKlientenEinsatz(patientId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["klienten-leistungsplanung", patientId] });
      qc.invalidateQueries({ queryKey: ["klienten-budgets", patientId] });
    },
  });
}

export function useUpdateKlientenEinsatz(patientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ einsatzId, body }: { einsatzId: string; body: UpdateEinsatzInput }) =>
      updateKlientenEinsatz(patientId, einsatzId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["klienten-leistungsplanung", patientId] });
      qc.invalidateQueries({ queryKey: ["klienten-budgets", patientId] });
    },
  });
}

export function useDeleteKlientenEinsatz(patientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (einsatzId: string) => deleteKlientenEinsatz(patientId, einsatzId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["klienten-leistungsplanung", patientId] });
      qc.invalidateQueries({ queryKey: ["klienten-budgets", patientId] });
    },
  });
}

export function useCloneKlientenEinsatz(patientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (einsatzId: string) => cloneKlientenEinsatz(patientId, einsatzId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["klienten-leistungsplanung", patientId] });
      qc.invalidateQueries({ queryKey: ["klienten-budgets", patientId] });
    },
  });
}

export function useAddPosition(patientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ einsatzId, body }: { einsatzId: string; body: AddPositionInput }) =>
      addPosition(patientId, einsatzId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["klienten-leistungsplanung", patientId] });
      qc.invalidateQueries({ queryKey: ["klienten-budgets", patientId] });
    },
  });
}

export function useUpdatePosition(patientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      einsatzId,
      posId,
      body,
    }: {
      einsatzId: string;
      posId: string;
      body: UpdatePositionInput;
    }) => updatePosition(patientId, einsatzId, posId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["klienten-leistungsplanung", patientId] });
      qc.invalidateQueries({ queryKey: ["klienten-budgets", patientId] });
    },
  });
}

export function useDeletePosition(patientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ einsatzId, posId }: { einsatzId: string; posId: string }) =>
      deletePosition(patientId, einsatzId, posId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["klienten-leistungsplanung", patientId] });
      qc.invalidateQueries({ queryKey: ["klienten-budgets", patientId] });
    },
  });
}

export function useKlientenBudgets(patientId: string) {
  return useQuery<KlientenBudget[]>({
    queryKey: ["klienten-budgets", patientId],
    queryFn: () => getKlientenBudgets(patientId),
    enabled: !!patientId,
    retry: false,
  });
}

export function useCreateKostenvoranschlag(patientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => createKostenvoranschlag(patientId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["klienten-kostenvoranschlaege", patientId] });
    },
  });
}

export function useKostenvoranschlaege(patientId: string) {
  return useQuery({
    queryKey: ["klienten-kostenvoranschlaege", patientId],
    queryFn: () => getKostenvoranschlaege(patientId),
    enabled: !!patientId,
    retry: false,
  });
}

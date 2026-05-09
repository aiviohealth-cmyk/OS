"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listLeistungsplaene,
  getLeistungsplan,
  createLeistungsplan,
  updateLeistungsplan,
  freigabeLeistungsplan,
  revokeFreigabe,
  listLeistungskomplexe,
  getPflegebudget,
  parseVerordnungQr,
  createVerordnung,
  type CreateLeistungsplanData,
  type UpdateLeistungsplanData,
  type FreigabeData,
  type CreateVerordnungData,
} from "@/lib/api/leistungsplanung";

export function useLeistungsplaene(patientId: string) {
  return useQuery({
    queryKey: ["leistungsplaene", patientId],
    queryFn: () => listLeistungsplaene(patientId),
    enabled: !!patientId,
  });
}

export function useLeistungsplan(planId: string) {
  return useQuery({
    queryKey: ["leistungsplan", planId],
    queryFn: () => getLeistungsplan(planId),
    enabled: !!planId,
  });
}

export function useCreateLeistungsplan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateLeistungsplanData) => createLeistungsplan(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ["leistungsplaene", data.patientId],
      });
    },
  });
}

export function useUpdateLeistungsplan(planId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateLeistungsplanData) =>
      updateLeistungsplan(planId, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["leistungsplan", planId] });
      queryClient.invalidateQueries({
        queryKey: ["leistungsplaene", data.patientId],
      });
    },
  });
}

export function useFreigabeLeistungsplan(planId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: FreigabeData) => freigabeLeistungsplan(planId, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["leistungsplan", planId] });
      queryClient.invalidateQueries({
        queryKey: ["leistungsplaene", data.patientId],
      });
    },
  });
}

export function useRevokeFreigabe(planId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => revokeFreigabe(planId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["leistungsplan", planId] });
      queryClient.invalidateQueries({
        queryKey: ["leistungsplaene", data.patientId],
      });
    },
  });
}

export function useLeistungskomplexe(bundesland?: string) {
  return useQuery({
    queryKey: ["leistungskomplexe", bundesland],
    queryFn: () => listLeistungskomplexe(bundesland),
    staleTime: 5 * 60 * 1000,
  });
}

export function usePflegebudget(patientId: string, monat: string) {
  return useQuery({
    queryKey: ["pflegebudget", patientId, monat],
    queryFn: () => getPflegebudget(patientId, monat),
    enabled: !!patientId && !!monat,
  });
}

export function useParseVerordnungQr() {
  return useMutation({
    mutationFn: (qrContent: string) => parseVerordnungQr(qrContent),
  });
}

export function useCreateVerordnung() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateVerordnungData) => createVerordnung(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["leistungsplaene", variables.patientId],
      });
    },
  });
}

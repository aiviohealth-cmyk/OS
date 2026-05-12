"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getEinsaetze,
  createEinsatz,
  updateEinsatz,
  deleteEinsatz,
  assignLeistung,
  removeLeistung,
  activatePlan,
  getLeistungskomplexe,
  type CreateEinsatzInput,
  type AssignLeistungInput,
  type Einsatz,
} from "@/lib/api/einsaetze";

export function useEinsaetze(patientId: string, planId: string) {
  return useQuery<Einsatz[]>({
    queryKey: ["einsaetze", patientId, planId],
    queryFn: () => getEinsaetze(patientId, planId),
    enabled: !!patientId && !!planId,
    retry: false,
  });
}

export function useCreateEinsatz(patientId: string, planId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateEinsatzInput) => createEinsatz(patientId, planId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["einsaetze", patientId, planId],
      });
    },
  });
}

export function useUpdateEinsatz() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      einsatzId,
      data,
    }: {
      einsatzId: string;
      data: Partial<CreateEinsatzInput>;
    }) => updateEinsatz(einsatzId, data),
    onSuccess: (_, { einsatzId }) => {
      const query = queryClient.getQueryData<any[]>(["einsaetze", einsatzId]);
      if (query) {
        queryClient.invalidateQueries({
          queryKey: ["einsaetze"],
        });
      }
    },
  });
}

export function useDeleteEinsatz() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (einsatzId: string) => deleteEinsatz(einsatzId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["einsaetze"],
      });
    },
  });
}

export function useAssignLeistung() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      einsatzId,
      data,
    }: {
      einsatzId: string;
      data: AssignLeistungInput;
    }) => assignLeistung(einsatzId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["einsaetze"],
      });
    },
  });
}

export function useRemoveLeistung() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      einsatzId,
      leistungId,
    }: {
      einsatzId: string;
      leistungId: string;
    }) => removeLeistung(einsatzId, leistungId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["einsaetze"],
      });
    },
  });
}

export function useActivatePlan(patientId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (planId: string) => activatePlan(patientId, planId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["leistungsplanung", "list", patientId],
      });
    },
  });
}

export function useLeistungskomplexe(bundesland: string) {
  return useQuery({
    queryKey: ["leistungskomplexe", bundesland],
    queryFn: () => getLeistungskomplexe(bundesland),
    enabled: !!bundesland,
    retry: false,
  });
}

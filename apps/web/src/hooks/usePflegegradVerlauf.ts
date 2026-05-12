"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getPflegegradVerlauf,
  createPflegegradVerlauf,
  updatePflegegradVerlauf,
  type PflegegradVerlauf,
  type CreatePflegegradVerlaufInput,
  type UpdatePflegegradVerlaufInput,
} from "@/lib/api/stammdaten";

export function usePflegegradVerlauf(patientId: string) {
  return useQuery({
    queryKey: ["stammdaten", "pflegegrad-verlauf", patientId],
    queryFn: () => getPflegegradVerlauf(patientId),
    enabled: !!patientId,
    retry: false,
  });
}

export function useCreatePflegegradVerlauf(patientId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePflegegradVerlaufInput) => createPflegegradVerlauf(patientId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["stammdaten", "pflegegrad-verlauf", patientId],
      });
      // Also invalidate the patient detail to refresh the current PG
      queryClient.invalidateQueries({
        queryKey: ["patients", patientId],
      });
    },
  });
}

export function useUpdatePflegegradVerlauf(patientId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      verlaufId,
      data,
    }: {
      verlaufId: string;
      data: UpdatePflegegradVerlaufInput;
    }) => updatePflegegradVerlauf(patientId, verlaufId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["stammdaten", "pflegegrad-verlauf", patientId],
      });
      queryClient.invalidateQueries({
        queryKey: ["patients", patientId],
      });
    },
  });
}

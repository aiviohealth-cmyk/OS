"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getEinsatzAssignments,
  putEinsatzAssignments,
  type EinsatzAssignmentsResponse,
} from "@/lib/api/leistungsplanung";

interface UseEinsatzAssignmentsOptions {
  onError?: (error: Error) => void;
}

export function useEinsatzAssignments(
  patientId: string,
  planId: string,
  options?: UseEinsatzAssignmentsOptions
) {
  const queryClient = useQueryClient();
  const key = ["einsatzAssignments", patientId, planId];

  const query = useQuery({
    queryKey: key,
    queryFn: () => getEinsatzAssignments(patientId, planId),
    enabled: !!patientId && !!planId,
    retry: false,
  });

  const mutation = useMutation({
    mutationFn: (body: Parameters<typeof putEinsatzAssignments>[2]) =>
      putEinsatzAssignments(patientId, planId, body),
    onSuccess: (data) => {
      queryClient.setQueryData(key, data);
    },
    onError: (error: Error) => {
      queryClient.invalidateQueries({ queryKey: key });
      options?.onError?.(error);
    },
  });

  return { query, mutation };
}

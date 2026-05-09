import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { dunningClient, type DunningConfig } from "@/lib/api/dunning";

export function useDunningConfig() {
  return useQuery({
    queryKey: ["dunning-config"],
    queryFn: async () => {
      const res = await dunningClient.getConfig();
      return res.data;
    },
  });
}

export function useUpdateDunningConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (config: Partial<DunningConfig>) =>
      dunningClient.updateConfig(config),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dunning-config"] });
    },
  });
}

export function useDunningStats() {
  return useQuery({
    queryKey: ["dunning-stats"],
    queryFn: async () => {
      const res = await dunningClient.getDashboardStats();
      return res.data;
    },
    refetchInterval: 60_000,
  });
}

export function useDunningCases() {
  return useQuery({
    queryKey: ["dunning-cases"],
    queryFn: async () => {
      const res = await dunningClient.listCases();
      return res.data;
    },
    refetchInterval: 60_000,
  });
}

export function usePauseDunningCase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => dunningClient.pauseCase(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dunning-cases"] });
      queryClient.invalidateQueries({ queryKey: ["dunning-stats"] });
    },
  });
}

export function useResolveDunningCase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => dunningClient.resolveCase(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dunning-cases"] });
      queryClient.invalidateQueries({ queryKey: ["dunning-stats"] });
    },
  });
}

export function useInkassoCSVExport() {
  return useMutation({
    mutationFn: async () => {
      const { blob, fileName } = await dunningClient.exportInkassoCSV();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
    },
  });
}

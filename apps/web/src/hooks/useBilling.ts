// @ts-nocheck
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { billingClient } from "@/lib/api/billing";
import type { ServiceRecord, BillingPeriod, BillingClaim } from "@/lib/api/billing";

// ============================================================================
// Service Records Hooks
// ============================================================================

export function useServiceRecords(filters?: {
  patientId?: string;
  staffId?: string;
  status?: string;
  period?: string;
}) {
  return useQuery({
    queryKey: ["billing-service-records", filters],
    queryFn: () => billingClient.listServiceRecords(filters),
    enabled: !!filters?.patientId || !!filters?.staffId,
  });
}

export function useServiceRecord(id: string) {
  return useQuery({
    queryKey: ["billing-service-record", id],
    queryFn: () => billingClient.getServiceRecord(id),
    enabled: !!id,
  });
}

export function useCreateServiceRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      patientId: string;
      staffId: string;
      lkId: string;
      performedAt: string;
      quantity?: number;
    }) => billingClient.createServiceRecord(data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["billing-service-records"],
      });
    },
  });
}

export function useConfirmServiceRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => billingClient.confirmServiceRecord(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ["billing-service-record", data.id],
      });
      queryClient.invalidateQueries({
        queryKey: ["billing-service-records"],
      });
    },
  });
}

export function useDeleteServiceRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => billingClient.deleteServiceRecord(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["billing-service-records"],
      });
    },
  });
}

// ============================================================================
// Billing Periods Hooks
// ============================================================================

export function useBillingPeriods(filters?: { status?: string }) {
  return useQuery({
    queryKey: ["billing-periods", filters],
    queryFn: () => billingClient.listBillingPeriods(filters),
  });
}

export function useBillingPeriod(id: string) {
  return useQuery({
    queryKey: ["billing-period", id],
    queryFn: () => billingClient.getBillingPeriod(id),
    enabled: !!id,
  });
}

export function useCloseBillingPeriod() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { year: number; month: number }) =>
      billingClient.closeBillingPeriod(data.year, data.month),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["billing-periods"] });
      queryClient.invalidateQueries({ queryKey: ["billing-claims"] });
      queryClient.invalidateQueries({ queryKey: ["billing-dashboard"] });
    },
  });
}

// ============================================================================
// Billing Claims Hooks
// ============================================================================

export function useBillingClaims(filters?: {
  patientId?: string;
  periodId?: string;
  status?: string;
  kostentraegerIk?: string;
}) {
  return useQuery({
    queryKey: ["billing-claims", filters],
    queryFn: () => billingClient.listBillingClaims(filters),
  });
}

export function useBillingClaim(id: string) {
  return useQuery({
    queryKey: ["billing-claim", id],
    queryFn: () => billingClient.getBillingClaim(id),
    enabled: !!id,
  });
}

export function useValidateClaim() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => billingClient.validateClaim(id),
    onSuccess: (_, claimId) => {
      queryClient.invalidateQueries({ queryKey: ["billing-claim", claimId] });
      queryClient.invalidateQueries({ queryKey: ["billing-claims"] });
    },
  });
}

export function useClaimPlausibility(claimId: string) {
  return useQuery({
    queryKey: ["billing-claim-plausibility", claimId],
    queryFn: () => billingClient.getClaimPlausibility(claimId),
    enabled: !!claimId,
  });
}

export function useResolvePlausibilityError() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      claimId: string;
      resultId: string;
      overrideReason: string;
    }) => billingClient.resolvePlausibilityError(data.claimId, data.resultId, data.overrideReason),
    onSuccess: (_, { claimId }) => {
      queryClient.invalidateQueries({
        queryKey: ["billing-claim-plausibility", claimId],
      });
    },
  });
}

// ============================================================================
// DTA Export Hooks
// ============================================================================

export function useExportDTA() {
  return useMutation({
    mutationFn: (claimId: string) => billingClient.exportDTA(claimId),
  });
}

export function useDownloadDTAFile() {
  return useMutation({
    mutationFn: (dtaFileId: string) => billingClient.downloadDTAFile(dtaFileId),
  });
}

// ============================================================================
// Dashboard Hooks
// ============================================================================

export function useBillingDashboard(year: number, month: number) {
  return useQuery({
    queryKey: ["billing-dashboard", year, month],
    queryFn: () => billingClient.getBillingDashboard(year, month),
  });
}

// ============================================================================
// Kostenträger Hooks
// ============================================================================

export function useKostentraegerList() {
  return useQuery({
    queryKey: ["kostentraeger-list"],
    queryFn: async () => {
      // TODO: Replace with actual API endpoint
      // For now, return mock data used by DTA export component
      return [
        { ik: "680111111", name: "AOK Nordwest" },
        { ik: "680222222", name: "DAK-Gesundheit" },
        { ik: "680333333", name: "Techniker Krankenkasse" },
        { ik: "680444444", name: "BKK" },
      ];
    },
  });
}

// ============================================================================
// Leistungskomplexe Hooks
// ============================================================================

export function useLeistungskomplexeList() {
  return useQuery({
    queryKey: ["leistungskomplexe-list"],
    queryFn: async () => {
      // TODO: Replace with actual API endpoint
      // For now, return mock frequently-used LKs
      return [
<<<<<<< HEAD
        { id: "lk01", lkNumber: "LK01", bezeichnung: "Kleine Morgen-/Abendtoilette" },
        { id: "lk03", lkNumber: "LK03", bezeichnung: "Große Morgen-/Abendtoilette" },
        { id: "lk05", lkNumber: "LK05", bezeichnung: "Behandlungspflege" },
        { id: "lk10", lkNumber: "LK10", bezeichnung: "Hausbesuch-Zuschlag" },
        { id: "lk21", lkNumber: "LK21", bezeichnung: "Hauswirtschaftliche Versorgung" },
=======
        {
          id: "lk01",
          lkNumber: "LK01",
          bezeichnung: "Kleine Morgen-/Abendtoilette",
        },
        {
          id: "lk03",
          lkNumber: "LK03",
          bezeichnung: "Große Morgen-/Abendtoilette",
        },
        { id: "lk05", lkNumber: "LK05", bezeichnung: "Behandlungspflege" },
        { id: "lk10", lkNumber: "LK10", bezeichnung: "Hausbesuch-Zuschlag" },
        {
          id: "lk21",
          lkNumber: "LK21",
          bezeichnung: "Hauswirtschaftliche Versorgung",
        },
>>>>>>> develop
      ];
    },
  });
}

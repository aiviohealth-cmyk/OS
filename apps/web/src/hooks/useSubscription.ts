import { useQuery } from "@tanstack/react-query";
import { subscriptionClient } from "@/lib/api/subscription";
import type { Subscription, BillingInfo } from "@/lib/api/subscription";

export function useSubscription() {
  return useQuery<Subscription>({
    queryKey: ["subscription"],
    queryFn: () => subscriptionClient.getSubscription(),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useBillingInfo() {
  return useQuery<BillingInfo>({
    queryKey: ["billing-info"],
    queryFn: () => subscriptionClient.getBillingInfo(),
    staleTime: 60 * 1000,
  });
}

export function useAvailablePlans() {
  return useQuery({
    queryKey: ["billing-plans"],
    queryFn: () => subscriptionClient.getAvailablePlans(),
    staleTime: 10 * 60 * 1000,
  });
}

export function useTrialStatus() {
  const { data: subscription } = useSubscription();

  if (!subscription)
<<<<<<< HEAD
    return { isTrial: false, isExpired: false, daysRemaining: null, isUrgent: false };
=======
    return {
      isTrial: false,
      isExpired: false,
      daysRemaining: null,
      isUrgent: false,
    };
>>>>>>> develop

  const isTrial = subscription.status === "trial";
  const isExpired =
    subscription.status === "suspended" || (isTrial && (subscription.trialDaysRemaining ?? 0) <= 0);
  const daysRemaining = subscription.trialDaysRemaining;
  const isUrgent = isTrial && daysRemaining !== null && daysRemaining <= 3;

  return { isTrial, isExpired, daysRemaining, isUrgent };
}

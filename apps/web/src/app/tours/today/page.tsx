"use client";

import { NavigationFAB, TourHeader, VisitList } from "@/components/tours";
import { useTourData } from "@/hooks/useTourData";
import { useDelayedLoading } from "@/hooks/useDelayedLoading";
import { useCallback } from "react";
import { Loader2 } from "lucide-react";
import { TourCardSkeleton } from "@/components/organisms/TourCardSkeleton";

export default function TodayTourPage() {
  const { visits, checkIn, checkOut, isOnline, isSyncing, isLoading } = useTourData({
    autoRefresh: true,
    refetchInterval: 30000,
    subscribeLive: true,
  });

  const loadingTier = useDelayedLoading(isLoading);
  const syncStatus = isSyncing ? ("syncing" as const) : ("idle" as const);

  const handleNavigate = useCallback(async () => {
    const activeVisit = visits.find((v) => v.status === "active");
    if (!activeVisit) return;
    const url = `https://maps.google.com/?q=${encodeURIComponent(activeVisit.patientAddress ?? "")}`;
    window.open(url, "_blank");
  }, [visits]);

  const completedCount = visits.filter((v) => v.status === "completed").length;
  const activeVisit = visits.find((v) => v.status === "active");
  const nextVisit = visits.find((v) => v.status === "pending");

  if (loadingTier === "spinner") {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-[var(--brand-ink)]" />
      </div>
    );
  }

  if (loadingTier === "skeleton") {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-8 px-4 space-y-3">
        <TourCardSkeleton />
        <TourCardSkeleton />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 pb-20 sm:pb-8">
      <TourHeader
        date={new Date()}
        nurseName=""
        completedCount={completedCount}
        totalCount={visits.length}
        isOffline={!isOnline}
        syncStatus={syncStatus}
      />

      <VisitList
        visits={visits as any}
        onCheckIn={checkIn}
        onCheckOut={checkOut}
        loadingVisitId={isSyncing ? "pending" : null}
      />

      {activeVisit && (
        <NavigationFAB
          targetAddress={activeVisit.patientAddress ?? ""}
          nextAddressPreview={nextVisit?.patientAddress ?? ""}
          onClick={handleNavigate}
        />
      )}
    </div>
  );
}

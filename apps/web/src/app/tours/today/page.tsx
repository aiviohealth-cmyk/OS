"use client";

import { NavigationFAB, TourHeader, VisitList } from "@/components/tours";
import { Loader2 } from "@/components/icons/lucide-compat";
import { useTourData } from "@/hooks/useTourData";
import { useCallback, useEffect, useState } from "react";

function TourCardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl bg-white dark:bg-slate-800 p-4 space-y-3 shadow-sm">
      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-2/3" />
      <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
      <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
    </div>
  );
}

export default function TodayTourPage() {
  const [slowLoad, setSlowLoad] = useState(false);
  const { visits, checkIn, checkOut, isOnline, isSyncing, isLoading } = useTourData({
    autoRefresh: true,
    refetchInterval: 30000,
    subscribeLive: true,
  });

  useEffect(() => {
    if (!isLoading) return;
    const t = setTimeout(() => setSlowLoad(true), 300);
    return () => clearTimeout(t);
  }, [isLoading]);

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

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 px-4 pt-6 space-y-3">
        {!slowLoad ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary-500" />
          </div>
        ) : (
          <>
            <TourCardSkeleton />
            <TourCardSkeleton />
            <TourCardSkeleton />
          </>
        )}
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

"use client";

import { useCallback } from "react";
import { TourHeader, VisitList, NavigationFAB } from "@/components/tours";
import { useTourData } from "@/hooks/useTourData";

export default function TodayTourPage() {
  const { visits, checkIn, checkOut, isOnline, isSyncing, isLoading } =
    useTourData({
      autoRefresh: true,
      refetchInterval: 30000,
      subscribeLive: true,
    });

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
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <p className="text-slate-500 dark:text-slate-400">Lade Tourplan…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 sm:pb-8">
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

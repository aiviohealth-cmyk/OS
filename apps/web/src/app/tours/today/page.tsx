<<<<<<< HEAD
// @ts-nocheck
=======
>>>>>>> develop
"use client";

import { useCallback } from "react";
import { TourHeader, VisitList, NavigationFAB } from "@/components/tours";
import { useTourData } from "@/hooks/useTourData";

<<<<<<< HEAD
// Mock data for development - will be replaced with real API data
const MOCK_VISITS = [
  {
    id: "visit-1",
    patientName: "Maria Schmidt",
    patientAddress: "Hauptstr. 123, 10115 Berlin",
    plannedStart: "09:00",
    plannedDurationMin: 45,
    services: ["Grundpflege", "Wundbehandlung"],
    status: "completed" as const,
  },
  {
    id: "visit-2",
    patientName: "Hans Müller",
    patientAddress: "Dorfstr. 45, 10115 Berlin",
    plannedStart: "10:00",
    plannedDurationMin: 30,
    services: ["Toilettenpflege"],
    status: "active" as const,
    actualStart: new Date().toISOString(),
  },
  {
    id: "visit-3",
    patientName: "Greta Werner",
    patientAddress: "Parkweg 78, 10115 Berlin",
    plannedStart: "11:00",
    plannedDurationMin: 60,
    services: ["Grundpflege", "Medikamentengabe", "Wundversorgung"],
    status: "pending" as const,
  },
  {
    id: "visit-4",
    patientName: "Wilhelm König",
    patientAddress: "Blütenstr. 12, 10115 Berlin",
    plannedStart: "13:00",
    plannedDurationMin: 40,
    services: ["Toilettenpflege"],
    status: "pending" as const,
  },
];

export default function TodayTourPage() {
  // Use the hook for fetching real data, but fall back to mock data in development
  const {
    visits: apiVisits = MOCK_VISITS,
    checkIn,
    checkOut,
    isOnline,
    isSyncing,
    isLoading,
  } = useTourData({
    autoRefresh: true,
    refetchInterval: 30000,
  });

  const visits = isLoading ? MOCK_VISITS : apiVisits;
  const syncStatus = isSyncing
    ? ("syncing" as const)
    : isLoading
      ? ("idle" as const)
      : ("idle" as const);
=======
export default function TodayTourPage() {
  const { visits, checkIn, checkOut, isOnline, isSyncing, isLoading } = useTourData({
    autoRefresh: true,
    refetchInterval: 30000,
    subscribeLive: true,
  });

  const syncStatus = isSyncing ? ("syncing" as const) : ("idle" as const);
>>>>>>> develop

  const handleNavigate = useCallback(async () => {
    const activeVisit = visits.find((v) => v.status === "active");
    if (!activeVisit) return;
<<<<<<< HEAD

    // Try to open Google Maps with the address
    const url = `https://maps.google.com/?q=${encodeURIComponent(activeVisit.patientAddress)}`;
=======
    const url = `https://maps.google.com/?q=${encodeURIComponent(activeVisit.patientAddress ?? "")}`;
>>>>>>> develop
    window.open(url, "_blank");
  }, [visits]);

  const completedCount = visits.filter((v) => v.status === "completed").length;
  const activeVisit = visits.find((v) => v.status === "active");
  const nextVisit = visits.find((v) => v.status === "pending");

<<<<<<< HEAD
=======
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <p className="text-slate-500 dark:text-slate-400">Lade Tourplan…</p>
      </div>
    );
  }

>>>>>>> develop
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 sm:pb-8">
      <TourHeader
        date={new Date()}
<<<<<<< HEAD
        nurseName="Maria Schmidt"
=======
        nurseName=""
>>>>>>> develop
        completedCount={completedCount}
        totalCount={visits.length}
        isOffline={!isOnline}
        syncStatus={syncStatus}
      />

      <VisitList
<<<<<<< HEAD
        visits={visits}
=======
        visits={visits as any}
>>>>>>> develop
        onCheckIn={checkIn}
        onCheckOut={checkOut}
        loadingVisitId={isSyncing ? "pending" : null}
      />

      {activeVisit && (
        <NavigationFAB
<<<<<<< HEAD
          targetAddress={activeVisit.patientAddress}
          nextAddressPreview={nextVisit?.patientAddress}
=======
          targetAddress={activeVisit.patientAddress ?? ""}
          nextAddressPreview={nextVisit?.patientAddress ?? ""}
>>>>>>> develop
          onClick={handleNavigate}
        />
      )}
    </div>
  );
}

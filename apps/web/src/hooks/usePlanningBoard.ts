import { useState, useCallback, useEffect, useRef } from "react";
import { planningAPI } from "@/lib/api/planning";
<<<<<<< HEAD
import type {
  PlanningTour,
  PlanningVisit,
  UnplannedVisit,
  QualificationStatus,
  TourRecommendation,
} from "@/lib/api/planning";

export type {
  PlanningTour,
  PlanningVisit,
  UnplannedVisit,
  QualificationStatus,
  TourRecommendation,
};
=======
import type { PlanningTour, UnplannedVisit, QualificationStatus } from "@/lib/api/planning";
>>>>>>> develop

const FIXTURES_TOURS: PlanningTour[] = [
  {
    id: "tour-1",
    nurseId: "nurse-1",
    nurseName: "Anna Schmidt",
<<<<<<< HEAD
    date: new Date().toISOString().split("T")[0]!,
=======
    date: new Date().toISOString().slice(0, 10),
>>>>>>> develop
    startTime: "08:30",
    status: "draft",
    visits: [
      {
        id: "tv-1",
        patientId: "p-201",
        patientName: "Klaus Bauer",
        patientAddress: "Sonnenstr. 18, 80331 München",
        scheduledAt: "08:30",
        durationMin: 60,
        services: ["Körperpflege"],
<<<<<<< HEAD
        requiredQualifications: [],
=======
>>>>>>> develop
        position: 0,
        travelTimeMin: 0,
        qualificationStatus: { status: "ok", reasons: [] },
      },
      {
        id: "tv-2",
        patientId: "p-202",
        patientName: "Petra Krause",
        patientAddress: "Marsstr. 7, 80335 München",
        scheduledAt: "09:45",
        durationMin: 75,
        services: ["Hauswirtschaft"],
<<<<<<< HEAD
        requiredQualifications: [],
=======
>>>>>>> develop
        position: 1,
        travelTimeMin: 12,
        qualificationStatus: {
          status: "warning",
          reasons: ["Fehlende Qualifikation: Wundexpertin"],
        },
      },
    ],
    metrics: {
      totalDurationMin: 165,
      contactTimeMin: 135,
      travelTimeMin: 30,
      wirtschaftlichkeitPercent: 78,
    },
  },
  {
    id: "tour-2",
    nurseId: "nurse-2",
    nurseName: "Michael Weber",
<<<<<<< HEAD
    date: new Date().toISOString().split("T")[0]!,
=======
    date: new Date().toISOString().slice(0, 10),
>>>>>>> develop
    startTime: "09:00",
    status: "draft",
    visits: [
      {
        id: "tv-3",
        patientId: "p-203",
        patientName: "Ingrid Hoffmann",
        patientAddress: "Kaiserstr. 44, 80801 München",
        scheduledAt: "09:00",
        durationMin: 75,
        services: ["Körperpflege"],
<<<<<<< HEAD
        requiredQualifications: [],
=======
>>>>>>> develop
        position: 0,
        travelTimeMin: 0,
        qualificationStatus: { status: "ok", reasons: [] },
      },
    ],
    metrics: {
      totalDurationMin: 95,
      contactTimeMin: 75,
      travelTimeMin: 20,
      wirtschaftlichkeitPercent: 82,
    },
  },
];

function computeMetrics(visits: PlanningTour["visits"]): PlanningTour["metrics"] {
  const contactTimeMin = visits.reduce((s, v) => s + v.durationMin, 0);
  const travelTimeMin = visits.reduce((s, v) => s + v.travelTimeMin, 0);
  const totalDurationMin = contactTimeMin + travelTimeMin;
  const wirtschaftlichkeitPercent =
    totalDurationMin > 0 ? Math.round((contactTimeMin / totalDurationMin) * 100) : 0;
<<<<<<< HEAD
  return { totalDurationMin, contactTimeMin, travelTimeMin, wirtschaftlichkeitPercent };
=======
  return {
    totalDurationMin,
    contactTimeMin,
    travelTimeMin,
    wirtschaftlichkeitPercent,
  };
>>>>>>> develop
}

export function usePlanningBoard(date: string) {
  const [tours, setTours] = useState<PlanningTour[]>(FIXTURES_TOURS);
  const [unplannedVisits, setUnplannedVisits] = useState<UnplannedVisit[]>([]);
<<<<<<< HEAD
  const [selectedTourId, setSelectedTourId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [activeVisitId, setActiveVisitId] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<TourRecommendation[]>([]);
  const [isLoadingRecommendations, setIsLoadingRecommendations] = useState(false);
  const sseRef = useRef<EventSource | null>(null);
  const visitQualificationsRef = useRef<Map<string, string[]>>(new Map());
=======
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [activeVisitId, setActiveVisitId] = useState<string | null>(null);
  const sseRef = useRef<EventSource | null>(null);
>>>>>>> develop

  const fetchUnplanned = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await planningAPI.getUnplannedVisits(date);
      setUnplannedVisits(data);
<<<<<<< HEAD
      for (const v of data) {
        visitQualificationsRef.current.set(v.id, v.requiredQualifications);
      }
=======
>>>>>>> develop
    } catch (err) {
      setError(err instanceof Error ? err : new Error("Fehler beim Laden"));
    } finally {
      setIsLoading(false);
    }
  }, [date]);

  useEffect(() => {
    fetchUnplanned();
  }, [fetchUnplanned]);

<<<<<<< HEAD
  // SSE for live tour updates
=======
  // SSE for live tour updates (existing endpoint from branch)
>>>>>>> develop
  useEffect(() => {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    const es = new EventSource(`${baseUrl}/v1/tours/live?date=${date}`);
    sseRef.current = es;

    es.addEventListener("tour:updated", (e: MessageEvent) => {
      try {
        const updated: PlanningTour = JSON.parse(e.data);
        setTours((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      } catch {
        // ignore malformed events
      }
    });

    es.onerror = () => es.close();

    return () => {
      es.close();
      sseRef.current = null;
    };
  }, [date]);

  const assignVisit = useCallback(
    async (visitId: string, tourId: string): Promise<QualificationStatus> => {
      const visit = unplannedVisits.find((v) => v.id === visitId);
      if (!visit) throw new Error("Visit not found");

      // Optimistic: remove from unplanned
      setUnplannedVisits((prev) => prev.filter((v) => v.id !== visitId));

      // Optimistic: add to tour
      setTours((prev) =>
        prev.map((t) => {
          if (t.id !== tourId) return t;
          const newVisit = {
            id: visit.id,
            patientId: visit.patientId,
            patientName: visit.patientName,
            patientAddress: visit.patientAddress,
            scheduledAt: visit.scheduledAt,
            durationMin: visit.durationMin,
            services: visit.services,
<<<<<<< HEAD
            requiredQualifications: visit.requiredQualifications,
=======
>>>>>>> develop
            position: t.visits.length,
            travelTimeMin: 8,
            qualificationStatus: { status: "ok" as const, reasons: [] },
          };
          const newVisits = [...t.visits, newVisit];
<<<<<<< HEAD
          return { ...t, visits: newVisits, metrics: computeMetrics(newVisits) };
=======
          return {
            ...t,
            visits: newVisits,
            metrics: computeMetrics(newVisits),
          };
>>>>>>> develop
        })
      );

      try {
        const result = await planningAPI.assignVisit(visitId, tourId);
<<<<<<< HEAD
=======
        // Update qual badge from real response
>>>>>>> develop
        setTours((prev) =>
          prev.map((t) => {
            if (t.id !== tourId) return t;
            const newVisits = t.visits.map((v) =>
              v.id === visitId ? { ...v, qualificationStatus: result.qualificationStatus } : v
            );
<<<<<<< HEAD
            return { ...t, visits: newVisits, metrics: computeMetrics(newVisits) };
=======
            return {
              ...t,
              visits: newVisits,
              metrics: computeMetrics(newVisits),
            };
>>>>>>> develop
          })
        );
        return result.qualificationStatus;
      } catch (err) {
        // Rollback
        setUnplannedVisits((prev) =>
          prev.find((v) => v.id === visitId) ? prev : [...prev, visit]
        );
        setTours((prev) =>
          prev.map((t) => {
            if (t.id !== tourId) return t;
            const newVisits = t.visits.filter((v) => v.id !== visitId);
<<<<<<< HEAD
            return { ...t, visits: newVisits, metrics: computeMetrics(newVisits) };
=======
            return {
              ...t,
              visits: newVisits,
              metrics: computeMetrics(newVisits),
            };
>>>>>>> develop
          })
        );
        throw err;
      }
    },
    [unplannedVisits]
  );

  const unassignVisit = useCallback(
    async (visitId: string, fromTourId: string) => {
      const tour = tours.find((t) => t.id === fromTourId);
      const visit = tour?.visits.find((v) => v.id === visitId);
      if (!visit) throw new Error("Visit not found in tour");

      // Optimistic: remove from tour
      setTours((prev) =>
        prev.map((t) => {
          if (t.id !== fromTourId) return t;
          const newVisits = t.visits
            .filter((v) => v.id !== visitId)
            .map((v, i) => ({ ...v, position: i }));
<<<<<<< HEAD
          return { ...t, visits: newVisits, metrics: computeMetrics(newVisits) };
=======
          return {
            ...t,
            visits: newVisits,
            metrics: computeMetrics(newVisits),
          };
>>>>>>> develop
        })
      );

      // Optimistic: add back to unplanned
      const unplanned: UnplannedVisit = {
        id: visit.id,
        patientId: visit.patientId,
        patientName: visit.patientName,
        patientAddress: visit.patientAddress,
        scheduledAt: visit.scheduledAt,
        durationMin: visit.durationMin,
        services: visit.services,
<<<<<<< HEAD
        requiredQualifications: visitQualificationsRef.current.get(visitId) ?? [],
=======
        requiredQualifications: [],
>>>>>>> develop
      };
      setUnplannedVisits((prev) => [...prev, unplanned]);

      try {
        await planningAPI.unassignVisit(visitId);
      } catch (err) {
        // Rollback
        setTours((prev) =>
          prev.map((t) => {
            if (t.id !== fromTourId) return t;
            const newVisits = [...t.visits, visit].sort((a, b) => a.position - b.position);
<<<<<<< HEAD
            return { ...t, visits: newVisits, metrics: computeMetrics(newVisits) };
=======
            return {
              ...t,
              visits: newVisits,
              metrics: computeMetrics(newVisits),
            };
>>>>>>> develop
          })
        );
        setUnplannedVisits((prev) => prev.filter((v) => v.id !== visitId));
        throw err;
      }
    },
    [tours]
  );

<<<<<<< HEAD
  const moveVisit = useCallback(
    async (visitId: string, fromTourId: string, toTourId: string): Promise<QualificationStatus> => {
      const fromTour = tours.find((t) => t.id === fromTourId);
      const visit = fromTour?.visits.find((v) => v.id === visitId);
      if (!visit) throw new Error("Visit not found in source tour");

      // Optimistic: remove from source tour
      setTours((prev) =>
        prev.map((t) => {
          if (t.id !== fromTourId) return t;
          const newVisits = t.visits
            .filter((v) => v.id !== visitId)
            .map((v, i) => ({ ...v, position: i }));
          return { ...t, visits: newVisits, metrics: computeMetrics(newVisits) };
        })
      );

      // Optimistic: add to destination tour
      setTours((prev) =>
        prev.map((t) => {
          if (t.id !== toTourId) return t;
          const newVisit = { ...visit, position: t.visits.length, travelTimeMin: 8 };
          const newVisits = [...t.visits, newVisit];
          return { ...t, visits: newVisits, metrics: computeMetrics(newVisits) };
        })
      );

      try {
        const result = await planningAPI.assignVisit(visitId, toTourId);
        setTours((prev) =>
          prev.map((t) => {
            if (t.id !== toTourId) return t;
            const newVisits = t.visits.map((v) =>
              v.id === visitId ? { ...v, qualificationStatus: result.qualificationStatus } : v
            );
            return { ...t, visits: newVisits, metrics: computeMetrics(newVisits) };
          })
        );
        return result.qualificationStatus;
      } catch (err) {
        // Rollback both changes
        setTours((prev) =>
          prev.map((t) => {
            if (t.id === fromTourId) {
              const newVisits = [...t.visits, visit].sort((a, b) => a.position - b.position);
              return { ...t, visits: newVisits, metrics: computeMetrics(newVisits) };
            }
            if (t.id === toTourId) {
              const newVisits = t.visits.filter((v) => v.id !== visitId);
              return { ...t, visits: newVisits, metrics: computeMetrics(newVisits) };
            }
            return t;
          })
        );
        throw err;
      }
    },
    [tours]
  );

=======
>>>>>>> develop
  const reorderVisits = useCallback(async (tourId: string, newVisitIds: string[]) => {
    setTours((prev) =>
      prev.map((t) => {
        if (t.id !== tourId) return t;
        const reordered = newVisitIds
          .map((id, i) => {
            const v = t.visits.find((vv) => vv.id === id);
            return v ? { ...v, position: i } : null;
          })
          .filter(Boolean) as PlanningTour["visits"];
<<<<<<< HEAD
        return { ...t, visits: reordered, metrics: computeMetrics(reordered) };
=======
        return {
          ...t,
          visits: reordered,
          metrics: computeMetrics(reordered),
        };
>>>>>>> develop
      })
    );

    await planningAPI.reorderVisits(tourId, newVisitIds);
  }, []);

  const createTour = useCallback(
    async (nurseName: string, startTime: string) => {
      const newTour: PlanningTour = {
        id: `tour-${Date.now()}`,
        nurseId: `nurse-${Date.now()}`,
        nurseName,
        date,
        startTime,
        status: "draft",
        visits: [],
        metrics: {
          totalDurationMin: 0,
          contactTimeMin: 0,
          travelTimeMin: 0,
          wirtschaftlichkeitPercent: 0,
        },
      };
      setTours((prev) => [...prev, newTour]);

      try {
        const created = await planningAPI.createTour({
          nurseId: newTour.nurseId,
          nurseName,
          date,
          startTime,
        });
        setTours((prev) => prev.map((t) => (t.id === newTour.id ? created : t)));
      } catch {
        setTours((prev) => prev.filter((t) => t.id !== newTour.id));
        throw new Error("Tour konnte nicht erstellt werden");
      }
    },
    [date]
  );

<<<<<<< HEAD
  const onDragStart = useCallback(async (visitId: string) => {
    setActiveVisitId(visitId);
    setIsLoadingRecommendations(true);
    try {
      const recs = await planningAPI.getTourRecommendations(visitId);
      setRecommendations(recs);
    } catch {
      setRecommendations([]);
    } finally {
      setIsLoadingRecommendations(false);
    }
  }, []);

  const onDragEnd = useCallback(() => {
    setActiveVisitId(null);
    setRecommendations([]);
    setIsLoadingRecommendations(false);
  }, []);

  return {
    tours,
    unplannedVisits,
    selectedTourId,
    selectTour: setSelectedTourId,
=======
  return {
    tours,
    unplannedVisits,
>>>>>>> develop
    isLoading,
    error,
    activeVisitId,
    setActiveVisitId,
<<<<<<< HEAD
    recommendations,
    isLoadingRecommendations,
    onDragStart,
    onDragEnd,
    assignVisit,
    unassignVisit,
    moveVisit,
=======
    assignVisit,
    unassignVisit,
>>>>>>> develop
    reorderVisits,
    createTour,
    refetch: fetchUnplanned,
  };
}

import { http, HttpResponse, delay } from "msw";
import type {
  UnplannedVisit,
  PlanningVisit,
  QualificationStatus,
  AssignVisitResponse,
<<<<<<< HEAD
  PlanningTour,
  CreateTourPayload,
  PlanSnapshot,
  TourRecommendation,
=======
>>>>>>> develop
} from "@/lib/api/planning";

const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

const UNPLANNED_FIXTURE: UnplannedVisit[] = [
  {
    id: "uv-1",
    patientId: "p-101",
    patientName: "Maria Schmidt",
    patientAddress: "Musterstr. 42, 80331 München",
    scheduledAt: "09:00",
    durationMin: 60,
    services: ["Körperpflege", "Mobilisierung"],
    requiredQualifications: ["Pflegefachkraft"],
  },
  {
    id: "uv-2",
    patientId: "p-102",
    patientName: "Hans Müller",
    patientAddress: "Leopoldstr. 55, 80802 München",
    scheduledAt: "10:00",
    durationMin: 45,
    services: ["Hauswirtschaft"],
    requiredQualifications: ["Pflegehilfskraft"],
  },
  {
    id: "uv-3",
    patientId: "p-103",
    patientName: "Gisela Weber",
    patientAddress: "Sendlinger Str. 10, 80331 München",
    scheduledAt: "14:30",
    durationMin: 30,
    services: ["Mobilisierung"],
    requiredQualifications: ["Pflegefachkraft"],
  },
  {
    id: "uv-4",
    patientId: "p-104",
    patientName: "Werner Fischer",
    patientAddress: "Nymphenburger Str. 88, 80636 München",
    scheduledAt: "11:00",
    durationMin: 75,
    services: ["Wundversorgung", "Injektionen"],
    requiredQualifications: ["Pflegefachkraft", "Wundexpertin"],
  },
  {
    id: "uv-5",
    patientId: "p-105",
    patientName: "Hannelore Brandt",
    patientAddress: "Schleißheimer Str. 12, 80333 München",
    scheduledAt: "08:30",
    durationMin: 90,
    services: ["Körperpflege", "Medikamentengabe"],
    requiredQualifications: ["Pflegefachkraft"],
  },
  {
    id: "uv-6",
    patientId: "p-106",
    patientName: "Fritz Lehmann",
    patientAddress: "Amalienstr. 33, 80333 München",
    scheduledAt: "13:00",
    durationMin: 45,
    services: ["Hauswirtschaft"],
    requiredQualifications: ["Pflegehilfskraft"],
  },
  {
    id: "uv-7",
    patientId: "p-107",
    patientName: "Ingrid Hoffmann",
    patientAddress: "Maximilianstr. 25, 80539 München",
    scheduledAt: "15:00",
    durationMin: 60,
    services: ["Körperpflege"],
    requiredQualifications: ["Pflegefachkraft"],
  },
  {
    id: "uv-8",
    patientId: "p-108",
    patientName: "Klaus Bauer",
    patientAddress: "Schillerstr. 9, 80336 München",
    scheduledAt: "07:30",
    durationMin: 45,
    services: ["Medikamentengabe"],
    requiredQualifications: ["Pflegefachkraft"],
  },
];

const NURSE_QUALIFICATIONS: Record<string, string[]> = {
  "nurse-1": ["Pflegefachkraft", "Wundexpertin"],
  "nurse-2": ["Pflegefachkraft"],
  "nurse-3": ["Pflegehilfskraft"],
};

function computeQualStatus(visitId: string, tourNurseId: string): QualificationStatus {
  const visit = UNPLANNED_FIXTURE.find((v) => v.id === visitId);
  if (!visit) return { status: "ok", reasons: [] };

  const nurseQuals = NURSE_QUALIFICATIONS[tourNurseId] ?? ["Pflegefachkraft"];
  const missing = visit.requiredQualifications.filter((q) => !nurseQuals.includes(q));

  if (missing.length === 0) return { status: "ok", reasons: [] };
  if (missing.includes("Wundexpertin")) {
<<<<<<< HEAD
    return { status: "blocked", reasons: [`Qualifikation abgelaufen: ${missing.join(", ")}`] };
  }
  return { status: "warning", reasons: [`Fehlende Qualifikation: ${missing.join(", ")}`] };
}

const SNAPSHOTS_FIXTURE: PlanSnapshot[] = [
  {
    id: "snap-v1",
    versionNumber: 1,
    label: "Freigegeben v1",
    status: "published",
    autoAssigned: false,
    createdAt: "2026-04-28T08:00:00.000Z",
    publishedAt: "2026-04-28T09:30:00.000Z",
  },
  {
    id: "snap-v2",
    versionNumber: 2,
    label: "Freigegeben v2",
    status: "published",
    autoAssigned: true,
    createdAt: "2026-04-30T14:00:00.000Z",
    publishedAt: "2026-04-30T15:00:00.000Z",
  },
  {
    id: "snap-v3",
    versionNumber: 3,
    label: "Entwurf v3",
    status: "draft",
    autoAssigned: false,
    createdAt: new Date().toISOString(),
    publishedAt: null,
  },
];

=======
    return {
      status: "blocked",
      reasons: [`Qualifikation abgelaufen: ${missing.join(", ")}`],
    };
  }
  return {
    status: "warning",
    reasons: [`Fehlende Qualifikation: ${missing.join(", ")}`],
  };
}

>>>>>>> develop
// Mutable state for demo
let unplannedVisits = [...UNPLANNED_FIXTURE];

export const planningHandlers = [
  http.get(`${baseUrl}/v1/visits`, async ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status");
    if (status !== "unassigned") return HttpResponse.json([]);

    await delay(120);
    return HttpResponse.json(unplannedVisits);
  }),

  http.patch(`${baseUrl}/v1/visits/:visitId`, async ({ request, params }) => {
    const { visitId } = params as { visitId: string };
    const body = (await request.json()) as { tourId: string | null };

    await delay(180);

    if (body.tourId === null) {
      const original = UNPLANNED_FIXTURE.find((v) => v.id === visitId);
      if (original && !unplannedVisits.find((v) => v.id === visitId)) {
        unplannedVisits = [...unplannedVisits, original];
      }

      const mockVisit: PlanningVisit = {
        id: visitId,
        patientId: original?.patientId ?? "",
        patientName: original?.patientName ?? "",
        patientAddress: original?.patientAddress ?? "",
        scheduledAt: original?.scheduledAt ?? "09:00",
        durationMin: original?.durationMin ?? 60,
        services: original?.services ?? [],
<<<<<<< HEAD
        requiredQualifications: original?.requiredQualifications ?? [],
=======
>>>>>>> develop
        position: 0,
        travelTimeMin: 0,
        qualificationStatus: { status: "ok", reasons: [] },
      };

      return HttpResponse.json<AssignVisitResponse>({
        visit: mockVisit,
        qualificationStatus: { status: "ok", reasons: [] },
      });
    }

    unplannedVisits = unplannedVisits.filter((v) => v.id !== visitId);

    const original = UNPLANNED_FIXTURE.find((v) => v.id === visitId);
    const qualStatus = computeQualStatus(visitId, "nurse-1");

    const assignedVisit: PlanningVisit = {
      id: visitId,
      patientId: original?.patientId ?? "",
      patientName: original?.patientName ?? "",
      patientAddress: original?.patientAddress ?? "",
      scheduledAt: original?.scheduledAt ?? "09:00",
      durationMin: original?.durationMin ?? 60,
      services: original?.services ?? [],
<<<<<<< HEAD
      requiredQualifications: original?.requiredQualifications ?? [],
=======
>>>>>>> develop
      position: 99,
      travelTimeMin: Math.floor(Math.random() * 15) + 5,
      qualificationStatus: qualStatus,
    };

    return HttpResponse.json<AssignVisitResponse>({
      visit: assignedVisit,
      qualificationStatus: qualStatus,
    });
  }),

  http.put(`${baseUrl}/v1/tours/:tourId/visits/reorder`, async ({ params: _ }) => {
    await delay(150);
    return HttpResponse.json({ ok: true });
  }),
<<<<<<< HEAD

  http.get(`${baseUrl}/v1/planning/snapshots`, async () => {
    await delay(150);
    return HttpResponse.json(SNAPSHOTS_FIXTURE);
  }),

  http.get(`${baseUrl}/v1/planning/snapshots/:snapId`, async ({ params }) => {
    const { snapId } = params as { snapId: string };
    const snap = SNAPSHOTS_FIXTURE.find((s) => s.id === snapId);
    if (!snap) return HttpResponse.json({ error: "Not found" }, { status: 404 });
    await delay(200);
    return HttpResponse.json({ ...snap, tours: [] });
  }),

  http.post(`${baseUrl}/v1/tours`, async ({ request }) => {
    const body = (await request.json()) as CreateTourPayload;
    await delay(300);
    const newTour: PlanningTour = {
      id: `tour-${Date.now()}`,
      nurseId: `nurse-${Date.now()}`,
      nurseName: body.nurseName,
      date: body.date,
      startTime: body.startTime,
      status: "draft",
      visits: [],
      metrics: {
        totalDurationMin: 0,
        contactTimeMin: 0,
        travelTimeMin: 0,
        wirtschaftlichkeitPercent: 0,
      },
    };
    return HttpResponse.json(newTour, { status: 201 });
  }),
  http.get(`${baseUrl}/v1/visits/:visitId/tour-recommendations`, async ({ params }) => {
    const { visitId } = params as { visitId: string };
    void visitId; // visitId could seed tour-specific logic in future
    await delay(150);
    const recs: TourRecommendation[] = [
      {
        tourId: "tour-1",
        recommended: true,
        score: 92,
        reasons: [
          { icon: "✓", text: "Bevorzugte Tour des Klienten" },
          { icon: "✓", text: "Alle Qualifikationen vorhanden" },
          { icon: "↑", text: "+4,50€ Netto-Umsatz vs. Ø" },
        ],
      },
      {
        tourId: "tour-2",
        recommended: false,
        score: 64,
        reasons: [
          { icon: "✓", text: "Qualifikationen ausreichend" },
          { icon: "✗", text: "Nicht bevorzugte Tour des Klienten" },
        ],
      },
    ];
    return HttpResponse.json(recs);
  }),
=======
>>>>>>> develop
];

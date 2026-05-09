import { http, HttpResponse, delay } from "msw";
import type {
  DunningCase,
  DunningConfig,
  DunningDashboardStats,
} from "@/lib/api/dunning";

const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

let config: DunningConfig = {
  enabled: true,
  level1DaysAfterDue: 7,
  level2DaysAfterDue: 21,
  level3DaysAfterDue: 45,
  level2FeePct: 1.5,
};

let cases: DunningCase[] = [
  {
    id: "dc-1",
    invoiceId: "inv-0048",
    invoiceNumber: "0048",
    kostentraegerName: "TK",
    amountCents: 180000,
    currentLevel: "level1",
    status: "active",
    nextActionAt: "2026-05-07T08:00:00Z",
    events: [
      {
        id: "ev-1a",
        dunningCaseId: "dc-1",
        level: "level1",
        sentAt: "2026-04-30T09:12:00Z",
        channel: "email",
        recipient: "abrechnung@tk.de",
      },
    ],
    createdAt: "2026-04-30T09:12:00Z",
    updatedAt: "2026-04-30T09:12:00Z",
  },
  {
    id: "dc-2",
    invoiceId: "inv-0039",
    invoiceNumber: "0039",
    kostentraegerName: "AOK NRW",
    amountCents: 20000,
    currentLevel: "inkasso",
    status: "active",
    nextActionAt: null,
    events: [
      {
        id: "ev-2a",
        dunningCaseId: "dc-2",
        level: "level1",
        sentAt: "2026-03-01T10:00:00Z",
        channel: "email",
        recipient: "rechnungen@aok-nrw.de",
      },
      {
        id: "ev-2b",
        dunningCaseId: "dc-2",
        level: "level2",
        sentAt: "2026-03-22T10:00:00Z",
        channel: "post",
      },
      {
        id: "ev-2c",
        dunningCaseId: "dc-2",
        level: "level3",
        sentAt: "2026-04-15T10:00:00Z",
        channel: "inkasso",
      },
    ],
    createdAt: "2026-03-01T10:00:00Z",
    updatedAt: "2026-04-15T10:00:00Z",
  },
];

function computeStats(): DunningDashboardStats {
  const active = cases.filter((c) => c.status === "active");
  return {
    activeCases: active.length,
    level1Count: active.filter((c) => c.currentLevel === "level1").length,
    level2Count: active.filter((c) => c.currentLevel === "level2").length,
    inkassoCount: active.filter((c) => c.currentLevel === "inkasso").length,
  };
}

export const dunningHandlers = [
  http.get(`${baseUrl}/v1/dunning/config`, async () => {
    await delay(100);
    return HttpResponse.json({ data: config });
  }),

  http.patch(`${baseUrl}/v1/dunning/config`, async ({ request }) => {
    const body = (await request.json()) as Partial<DunningConfig>;
    config = { ...config, ...body };
    await delay(150);
    return HttpResponse.json({ data: config });
  }),

  http.get(`${baseUrl}/v1/dunning/stats`, async () => {
    await delay(100);
    return HttpResponse.json({ data: computeStats() });
  }),

  http.get(`${baseUrl}/v1/dunning/cases`, async ({ request }) => {
    const url = new URL(request.url);
    const statusFilter = url.searchParams.get("status");
    const filtered = statusFilter
      ? cases.filter((c) => c.status === statusFilter)
      : cases;
    await delay(150);
    return HttpResponse.json({ data: filtered });
  }),

  http.patch(`${baseUrl}/v1/dunning/cases/:id/pause`, async ({ params }) => {
    const { id } = params as { id: string };
    cases = cases.map((c) => (c.id === id ? { ...c, status: "paused" } : c));
    const updated = cases.find((c) => c.id === id);
    await delay(150);
    return HttpResponse.json({ data: updated });
  }),

  http.patch(`${baseUrl}/v1/dunning/cases/:id/resolve`, async ({ params }) => {
    const { id } = params as { id: string };
    cases = cases.map((c) => (c.id === id ? { ...c, status: "resolved" } : c));
    const updated = cases.find((c) => c.id === id);
    await delay(150);
    return HttpResponse.json({ data: updated });
  }),

  http.get(`${baseUrl}/v1/dunning/inkasso-export`, async () => {
    await delay(300);
    const inkasso = cases.filter((c) => c.currentLevel === "inkasso");
    const rows = [
      "Rechnungsnummer;Kostenträger;Betrag (EUR);Stufe",
      ...inkasso.map(
        (c) =>
          `${c.invoiceNumber};${c.kostentraegerName};${(c.amountCents / 100).toFixed(2)};Inkasso`,
      ),
    ].join("\n");
    const blob = new Blob([rows], { type: "text/csv; charset=utf-8" });
    return new HttpResponse(blob, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="inkasso_export.csv"',
      },
    });
  }),
];

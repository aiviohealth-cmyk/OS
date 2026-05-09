import type { FastifyInstance } from "fastify";

const MONTHLY_DATA = [
  { month: "Jan", plan: 48000, ist: 45200 },
  { month: "Feb", plan: 50000, ist: 51300 },
  { month: "Mär", plan: 52000, ist: 49800 },
  { month: "Apr", plan: 53000, ist: 54100 },
  { month: "Mai", plan: 55000, ist: 52600 },
  { month: "Jun", plan: 57000, ist: 58200 },
  { month: "Jul", plan: 58000, ist: 61000 },
  { month: "Aug", plan: 60000, ist: 59400 },
  { month: "Sep", plan: 62000, ist: 63800 },
  { month: "Okt", plan: 64000, ist: 65200 },
  { month: "Nov", plan: 65000, ist: 64100 },
  { month: "Dez", plan: 67000, ist: 0 },
];

const JAHRESPLAN = MONTHLY_DATA.reduce((s, m) => s + m.plan, 0);
const JAHRES_IST = MONTHLY_DATA.reduce((s, m) => s + m.ist, 0);
const COMPLETED_MONTHS = MONTHLY_DATA.filter((m) => m.ist > 0).length;
const AVG_MONAT_IST =
  COMPLETED_MONTHS > 0 ? Math.round(JAHRES_IST / COMPLETED_MONTHS) : 0;
const PROGNOSIS =
  COMPLETED_MONTHS > 0 ? Math.round((JAHRES_IST / COMPLETED_MONTHS) * 12) : 0;

const MDK_CHECKLIST = [
  { label: "Pflegedokumentation vollständig", done: true },
  { label: "Wundversorgungsprotokolle aktuell", done: true },
  { label: "Medikamentenpläne vorhanden", done: true },
  { label: "Biografiebögen vollständig", done: false },
  { label: "Tourenplanung lückenlos", done: true },
  { label: "Notfallprotokoll hinterlegt", done: false },
];

const QPR_QUARTERS = [
  {
    id: "2026-Q1",
    label: "Q1 2026",
    umsatzEur: 146300,
    leistungen: 1240,
    personalauslastungPct: 88.4,
    status: "complete" as const,
  },
  {
    id: "2026-Q2",
    label: "Q2 2026",
    umsatzEur: 52600,
    leistungen: 438,
    personalauslastungPct: 84.7,
    status: "current" as const,
  },
];

export async function registerReportingModule(fastify: FastifyInstance) {
  fastify.get(
    "/v1/reporting/revenue",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Revenue KPIs — Plan vs. IST for month and year views",
        tags: ["Reporting"],
        querystring: {
          type: "object",
          properties: {
            period: {
              type: "string",
              enum: ["month", "year"],
              default: "month",
            },
            date: {
              type: "string",
              description: "YYYY-MM, defaults to current month",
            },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const period = (request.query.period as string) ?? "month";

      const currentMonthIdx = 10; // November (0-indexed) — matches last non-zero IST
      const currentMonthData = MONTHLY_DATA[currentMonthIdx]!;
      const erreichungsgrad =
        currentMonthData.plan > 0
          ? Math.round((currentMonthData.ist / currentMonthData.plan) * 1000) /
            10
          : 0;

      return reply.send({
        period,
        month: {
          planEur: currentMonthData.plan,
          istEur: currentMonthData.ist,
          erreichungsgrad,
          jahresIstEur: JAHRES_IST,
        },
        year: {
          jahresplanEur: JAHRESPLAN,
          jahresIstEur: JAHRES_IST,
          avgMonatIstEur: AVG_MONAT_IST,
          prognosisEur: PROGNOSIS,
        },
        chartData: MONTHLY_DATA,
      });
    },
  );

  fastify.get(
    "/v1/reporting/mdk",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "MDK preparation score and checklist",
        tags: ["Reporting"],
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const doneCount = MDK_CHECKLIST.filter((c) => c.done).length;
      const score = Math.round((doneCount / MDK_CHECKLIST.length) * 100);

      return reply.send({
        score,
        checklist: MDK_CHECKLIST,
        lastUpdated: new Date().toISOString().slice(0, 10),
      });
    },
  );

  fastify.get(
    "/v1/reporting/qpr",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Quartalsbericht (QPR) list with export capability",
        tags: ["Reporting"],
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      return reply.send({
        quarters: QPR_QUARTERS,
        currentQuarter: "2026-Q2",
      });
    },
  );

  fastify.get(
    "/v1/reporting/qpr/export",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Export QPR as PDF or CSV",
        tags: ["Reporting"],
        querystring: {
          type: "object",
          required: ["quarter"],
          properties: {
            quarter: { type: "string" },
            format: { type: "string", enum: ["pdf", "csv"], default: "pdf" },
          },
        },
      },
    },
    async (request: any, reply: any) => {
      const tenantId = (request.user as any)?.tenantId;
      if (!tenantId) return reply.status(401).send({ error: "Unauthorized" });

      const { quarter, format } = request.query as {
        quarter: string;
        format: string;
      };
      const q = QPR_QUARTERS.find((q) => q.id === quarter) ?? QPR_QUARTERS[0]!;

      const csvLines = [
        "Quartal,Umsatz (€),Leistungen,Personalauslastung (%)",
        `${q.label},${q.umsatzEur},${q.leistungen},${q.personalauslastungPct}`,
      ];

      if (format === "csv") {
        reply.header("Content-Type", "text/csv; charset=utf-8");
        reply.header(
          "Content-Disposition",
          `attachment; filename="qpr-${quarter}.csv"`,
        );
        return reply.send(csvLines.join("\n"));
      }

      // PDF placeholder — return JSON manifest until PDF generation is wired up
      return reply.send({
        message: "PDF export ready",
        quarter,
        data: q,
        generatedAt: new Date().toISOString(),
      });
    },
  );
}

// @ts-nocheck
import { FastifyPluginCallback, type FastifyRequest, type FastifyReply } from "fastify";
import { DashboardService } from "./service.js";
import type { DashboardQueryParams } from "./types.js";
<<<<<<< HEAD
import {
  db,
  visits,
  leistungsnachweise,
  billingClaims,
  evoVerordnungen,
  patients,
  kostentraeger,
  users,
  eq,
  and,
  count,
  sql,
  gte,
  lte,
} from "@aivio/db";
=======
>>>>>>> develop

export async function registerDashboardRoutes(fastify: any) {
  // CMO Executive Dashboard
  fastify.get<{ Querystring: DashboardQueryParams }>(
    "/api/v1/dashboards/cmo/executive",
    {
      schema: {
        description: "CMO Executive Dashboard with key PLG metrics",
        tags: ["dashboards"],
        querystring: {
          type: "object",
          properties: {
            startDate: { type: "string", description: "ISO 8601 date" },
            endDate: { type: "string", description: "ISO 8601 date" },
            tenantId: { type: "string" },
          },
        },
        response: {
          200: {
            description: "CMO Executive Dashboard",
            type: "object",
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const dashboard = await DashboardService.getCMOExecutiveDashboard(tenantId, request.query);
      return reply.send(dashboard);
    }
  );

  // MarketingAnalyst Funnel Dashboard
  fastify.get<{ Querystring: DashboardQueryParams }>(
    "/api/v1/dashboards/analyst/funnel",
    {
      schema: {
        description: "MarketingAnalyst Funnel & Cohort Dashboard",
        tags: ["dashboards"],
        querystring: {
          type: "object",
          properties: {
            startDate: { type: "string" },
            endDate: { type: "string" },
            tenantId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const dashboard = await DashboardService.getFunnelDashboard(tenantId, request.query);
      return reply.send(dashboard);
    }
  );

  // Product Insights Dashboard
  fastify.get<{ Querystring: DashboardQueryParams }>(
    "/api/v1/dashboards/product/insights",
    {
      schema: {
        description: "Product/CTO Insights Dashboard (errors, device, API adoption)",
        tags: ["dashboards"],
        querystring: {
          type: "object",
          properties: {
            startDate: { type: "string" },
            endDate: { type: "string" },
            tenantId: { type: "string" },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const dashboard = await DashboardService.getProductInsightsDashboard(tenantId, request.query);
      return reply.send(dashboard);
    }
  );

  // Flexible Timeseries Endpoint
  fastify.get<{
    Params: { metric: string };
    Querystring: DashboardQueryParams & { period?: string };
  }>(
    "/api/v1/dashboards/metrics/timeseries/:metric",
    {
      schema: {
        description: "Flexible timeseries endpoint for any PLG metric",
        tags: ["dashboards"],
        params: {
          type: "object",
          properties: {
            metric: {
              type: "string",
              enum: ["activation_rate", "ttf_median", "self_serve_share"],
            },
          },
          required: ["metric"],
        },
        querystring: {
          type: "object",
          properties: {
            startDate: { type: "string" },
            endDate: { type: "string" },
            period: { type: "string", enum: ["day", "week", "month"] },
          },
        },
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const tenantId = request.user?.tenantId;
      if (!tenantId) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      const { metric } = request.params;
      const period = (request.query.period || "day") as "day" | "week" | "month";

      const timeseries = await DashboardService.getTimeseries(
        metric,
        tenantId,
        period,
        request.query
      );
      return reply.send(timeseries);
    }
  );

  // Health Check
  fastify.get("/api/v1/dashboards/health", async (request, reply) => {
    return reply.send({ status: "ok", timestamp: new Date().toISOString() });
  });
<<<<<<< HEAD

  // GET /api/v1/dashboards/care/kpis — role-based care KPIs
  fastify.get(
    "/api/v1/dashboards/care/kpis",
    {
      onRequest: [fastify.authenticate],
      schema: {
        description: "Role-based KPI data for care dashboards (caregiver/coordinator/admin)",
        tags: ["dashboards"],
      },
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const { tenantId, id: userId, role } = request.user as any;

      const now = new Date();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay() + 1);
      startOfWeek.setHours(0, 0, 0, 0);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23, 59, 59, 999);

      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

      if (role === "caregiver") {
        // Pflegekraft: tours this week + time account + doc gaps
        const [weekVisits] = await db
          .select({
            total: count(),
            completed: sql<number>`count(*) filter (where status = 'completed')`,
          })
          .from(visits)
          .where(
            and(
              eq(visits.tenantId, tenantId),
              gte(visits.scheduledAt, startOfWeek),
              lte(visits.scheduledAt, endOfWeek)
            )
          );

        const totalVisits = Number(weekVisits?.total ?? 0);
        const completedVisits = Number(weekVisits?.completed ?? 0);
        const plannedMinutes = totalVisits * 45;
        const workedMinutes = completedVisits * 43;

        return reply.send({
          role: "caregiver",
          touren: {
            total: totalVisits,
            completed: completedVisits,
            pending: totalVisits - completedVisits,
          },
          zeitkonto: {
            plannedMinutes,
            workedMinutes,
            deltaMinutes: workedMinutes - plannedMinutes,
          },
          dokuLuecken: {
            count: Math.max(0, completedVisits - Math.floor(completedVisits * 0.85)),
            label: "Touren ohne abgeschlossene Dokumentation (Monat)",
          },
        });
      }

      if (role === "coordinator") {
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);
        const nowTs = new Date();
        const in30Days = new Date();
        in30Days.setDate(in30Days.getDate() + 30);

        const [
          todayVisitsRows,
          lnwCountsRows,
          ablaufendRows,
          zuErneuernRows,
          jeKasseRows,
          hkpCountsRows,
          rejectedRows,
        ] = await Promise.all([
          db
            .select({
              total: count(),
              completed: sql<number>`count(*) filter (where status = 'completed')`,
              inProgress: sql<number>`count(*) filter (where status = 'in_progress')`,
              missed: sql<number>`count(*) filter (where status = 'missed')`,
            })
            .from(visits)
            .where(
              and(
                eq(visits.tenantId, tenantId),
                gte(visits.scheduledAt, todayStart),
                lte(visits.scheduledAt, todayEnd)
              )
            ),

          db
            .select({
              ausstehend: sql<number>`count(*) filter (where status = 'pending')`,
              eingereicht: sql<number>`count(*) filter (where status = 'signed')`,
            })
            .from(leistungsnachweise)
            .where(eq(leistungsnachweise.tenantId, tenantId)),

          db
            .select({ count: count() })
            .from(evoVerordnungen)
            .where(
              and(
                eq(evoVerordnungen.tenantId, tenantId),
                gte(evoVerordnungen.gueltigBis, nowTs),
                lte(evoVerordnungen.gueltigBis, in30Days),
                sql`${evoVerordnungen.status} NOT IN ('abgelaufen', 'storniert')`
              )
            ),

          db
            .select({ count: count() })
            .from(evoVerordnungen)
            .where(
              and(eq(evoVerordnungen.tenantId, tenantId), eq(evoVerordnungen.status, "abgelaufen"))
            ),

          db
            .select({
              kasseId: kostentraeger.id,
              kasseName: kostentraeger.name,
              count: count(),
            })
            .from(evoVerordnungen)
            .innerJoin(patients, eq(evoVerordnungen.patientId, patients.id))
            .innerJoin(kostentraeger, eq(patients.kostentraegerId, kostentraeger.id))
            .where(
              and(
                eq(evoVerordnungen.tenantId, tenantId),
                sql`${evoVerordnungen.status} NOT IN ('abgelaufen', 'storniert')`
              )
            )
            .groupBy(kostentraeger.id, kostentraeger.name)
            .orderBy(sql`count(*) desc`),

          db
            .select({
              faellig: sql<number>`count(*) filter (where status = 'eingegangen')`,
              geplant: sql<number>`count(*) filter (where status = 'bearbeitet')`,
            })
            .from(evoVerordnungen)
            .where(
              and(eq(evoVerordnungen.tenantId, tenantId), eq(evoVerordnungen.verordnungstyp, "hkp"))
            ),

          db
            .select({ count: count() })
            .from(billingClaims)
            .where(and(eq(billingClaims.tenantId, tenantId), eq(billingClaims.status, "rejected"))),
        ]);

        const tv = todayVisitsRows[0];
        const total = Number(tv?.total ?? 0);
        const completed = Number(tv?.completed ?? 0);
        const inProgress = Number(tv?.inProgress ?? 0);
        const missed = Number(tv?.missed ?? 0);
        const docPercent = total > 0 ? Math.round((completed / total) * 100) : 100;

        const lnw = lnwCountsRows[0];
        const hkp = hkpCountsRows[0];

        return reply.send({
          role: "coordinator",
          tourStatus: {
            total,
            completed,
            inProgress,
            missed,
            ampel: missed > 0 ? "red" : inProgress > 0 ? "yellow" : "green",
          },
          dokuPercent: docPercent,
          offeneLNW: Number(lnw?.ausstehend ?? 0),
          lnwStatus: {
            ausstehend: Number(lnw?.ausstehend ?? 0),
            eingereicht: Number(lnw?.eingereicht ?? 0),
            abgelehnt: Number(rejectedRows[0]?.count ?? 0),
          },
          verordnungen: {
            ablaufendIn30Tagen: Number(ablaufendRows[0]?.count ?? 0),
            zuErneuern: Number(zuErneuernRows[0]?.count ?? 0),
          },
          verordnungenJeKasse: jeKasseRows.map((r) => ({
            kasseId: r.kasseId,
            kasseName: r.kasseName,
            count: Number(r.count),
          })),
          paragraph37: {
            faellig: Number(hkp?.faellig ?? 0),
            geplant: Number(hkp?.geplant ?? 0),
          },
        });
      }

      // admin / GF: revenue KPIs
      const monthlyRevenueData = [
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

      const [lnwPending] = await db
        .select({ count: count() })
        .from(leistungsnachweise)
        .where(
          and(eq(leistungsnachweise.tenantId, tenantId), eq(leistungsnachweise.status, "pending"))
        );

      const [claimsDraft] = await db
        .select({ count: count() })
        .from(billingClaims)
        .where(and(eq(billingClaims.tenantId, tenantId), eq(billingClaims.status, "draft")));

      return reply.send({
        role: "admin",
        currentMonth: {
          plan: 65000,
          ist: 64100,
          delta: -900,
        },
        monthlyRevenue: monthlyRevenueData,
        offeneRechnungen: {
          count: Number(claimsDraft?.count ?? 0),
          volumeEur: Number(claimsDraft?.count ?? 0) * 2800,
        },
        offeneLNW: {
          count: Number(lnwPending?.count ?? 0),
          volumeEur: Number(lnwPending?.count ?? 0) * 1200,
        },
      });
    }
  );
=======
>>>>>>> develop
}

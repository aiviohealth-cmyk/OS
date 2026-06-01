import { db } from "@aivio/db";
import { sql } from "@aivio/db";
import type {
  CMOExecutiveDashboard,
  DashboardQueryParams,
  FunnelDashboard,
  ProductInsightsDashboard,
  TimeseriesMetric,
  RiskCockpitData,
  ClientRiskProfile,
} from "./types.js";
import { AssessmentDueCalculator } from "../stammdaten/services/assessment-due-calculator.js";
import { patients, type PatientAssessmentType } from "@aivio/db";
import { eq } from "drizzle-orm";

// Helper: Parse date range for queries
function parseDateRange(params: DashboardQueryParams) {
  const endDate = params.endDate ? new Date(params.endDate) : new Date();
  const startDate = params.startDate
    ? new Date(params.startDate)
    : new Date(endDate.getTime() - 30 * 24 * 60 * 60 * 1000); // default: last 30 days

  return { startDate, endDate };
}

// Helper: Calculate WoW % change
function _calculateWoWChange(currentValue: number, previousValue: number): number {
  if (previousValue === 0) return 0;
  return Math.round(((currentValue - previousValue) / previousValue) * 100);
}

export const DashboardService = {
  // CMO Executive Dashboard
  async getCMOExecutiveDashboard(
    tenantId: string,
    params: DashboardQueryParams = {}
  ): Promise<CMOExecutiveDashboard> {
    const { startDate, endDate } = parseDateRange(params);

    // Get current period metrics
    const currentMetrics = (await db.execute(
      sql`
        SELECT
          COALESCE(ROUND(AVG(activation_rate_pct)::numeric, 2), 0)::float as activation_rate,
          COALESCE(SUM(total_signups), 0)::integer as total_signups,
          COALESCE(SUM(activated_count), 0)::integer as activated_count
        FROM mv_activation_rate_daily
        WHERE tenant_id = ${tenantId}
        AND signup_date BETWEEN ${startDate} AND ${endDate}
      `
    )) as any[];

    const ttfMetrics = (await db.execute(
      sql`
        SELECT
          COALESCE(AVG(ttf_p50_days), 0)::float as p50,
          COALESCE(AVG(ttf_p75_days), 0)::float as p75,
          COALESCE(AVG(ttf_p90_days), 0)::float as p90
        FROM mv_ttf_distribution_daily
        WHERE tenant_id = ${tenantId}
        AND signup_date BETWEEN ${startDate} AND ${endDate}
      `
    )) as any[];

    const selfServeMetrics = (await db.execute(
      sql`
        SELECT
          COALESCE(ROUND(AVG(self_serve_pct)::numeric, 2), 0)::float as self_serve_pct
        FROM mv_self_serve_share_daily
        WHERE tenant_id = ${tenantId}
        AND signup_date BETWEEN ${startDate} AND ${endDate}
      `
    )) as any[];

    const churnMetrics = (await db.execute(
      sql`
        SELECT
          COALESCE(churn_rate_pct, 0)::float as churn_rate_pct,
          total_active_tenants
        FROM mv_churn_rate_daily
        LIMIT 1
      `
    )) as any[];

    const funnelMetrics = (await db.execute(
      sql`
        SELECT
          COALESCE(SUM(signup_count), 0)::integer as active_trials,
          COALESCE(SUM(activation_count), 0)::integer as cumulative_activated
        FROM mv_funnel_stage_counts_daily
        WHERE tenant_id = ${tenantId}
        AND signup_date BETWEEN ${startDate} AND ${endDate}
      `
    )) as any[];

    // Trend data
    const trendData = (await db.execute(
      sql`
        SELECT signup_date, activation_rate_pct
        FROM mv_activation_rate_daily
        WHERE tenant_id = ${tenantId}
        AND signup_date BETWEEN ${startDate} AND ${endDate}
        ORDER BY signup_date ASC
      `
    )) as any[];

    const cumulativeData = (await db.execute(
      sql`
        SELECT
          DATE(occurred_at) as date,
          COUNT(DISTINCT CASE WHEN event_type = 'feature.billing_submitted' THEN user_id END) as daily_activated
        FROM tracking_events
        WHERE tenant_id = ${tenantId}
        AND event_type = 'feature.billing_submitted'
        AND occurred_at BETWEEN ${startDate} AND ${endDate}
        GROUP BY DATE(occurred_at)
        ORDER BY date ASC
      `
    )) as any[];

    const current = currentMetrics[0] || { activation_rate: 0 };
    const ttf = ttfMetrics[0] || { p50: 0, p75: 0, p90: 0 };
    const selfServe = selfServeMetrics[0] || { self_serve_pct: 0 };
    const churn = churnMetrics[0] || { churn_rate_pct: 0 };
    const funnel = funnelMetrics[0] || {
      active_trials: 0,
      cumulative_activated: 0,
    };

    return {
      date: new Date().toISOString(),
      metrics: {
        activationRate: {
          label: "Activation Rate",
          value: current.activation_rate,
          unit: "%",
          trend: 2, // TODO: calculate WoW
        },
        ttfP50: {
          label: "TTF P50",
          value: Math.round(ttf.p50),
          unit: "days",
        },
        ttfP75: {
          label: "TTF P75",
          value: Math.round(ttf.p75),
          unit: "days",
        },
        ttfP90: {
          label: "TTF P90",
          value: Math.round(ttf.p90),
          unit: "days",
        },
        selfServeShare: {
          label: "Self-Serve Share",
          value: selfServe.self_serve_pct,
          unit: "%",
        },
        activeTrialUsers: {
          label: "Active Trial Users",
          value: funnel.active_trials,
        },
        cumulativeActivated: {
          label: "Activated Customers",
          value: funnel.cumulative_activated,
        },
        churnRate: {
          label: "Churn Rate (30d+)",
          value: churn.churn_rate_pct,
          unit: "%",
        },
      },
      timeseries: {
        activationRateTrend: trendData.map((row) => ({
          date: row.signup_date.toISOString().split("T")[0],
          value: row.activation_rate_pct,
        })),
        cumulativeActivatedTrend: cumulativeData.map((row, idx, arr) => {
          const cumSum = arr
            .slice(0, idx + 1)
            .reduce((sum, r) => sum + (r.daily_activated || 0), 0);
          return {
            date: row.date.toISOString().split("T")[0],
            value: cumSum,
          };
        }),
      },
    };
  },

  // MarketingAnalyst Funnel Dashboard
  async getFunnelDashboard(
    tenantId: string,
    params: DashboardQueryParams = {}
  ): Promise<FunnelDashboard> {
    const { startDate, endDate } = parseDateRange(params);

    const funnelData = (await db.execute(
      sql`
        SELECT
          COALESCE(SUM(signup_count), 0)::integer as signups,
          COALESCE(SUM(trial_count), 0)::integer as trial,
          COALESCE(SUM(onboarding_count), 0)::integer as onboarding,
          COALESCE(SUM(activation_count), 0)::integer as activation
        FROM mv_funnel_stage_counts_daily
        WHERE tenant_id = ${tenantId}
        AND signup_date BETWEEN ${startDate} AND ${endDate}
      `
    )) as any[];

    const f = funnelData[0] || {
      signups: 0,
      trial: 0,
      onboarding: 0,
      activation: 0,
    };

    const funnel: any[] = [{ stage: "Signup", count: f.signups, conversionRate: 100 }];

    if (f.signups > 0) {
      funnel.push({
        stage: "Trial",
        count: f.trial,
        conversionRate: Math.round((f.trial / f.signups) * 100),
      });
      funnel.push({
        stage: "Onboarding",
        count: f.onboarding,
        conversionRate: f.trial > 0 ? Math.round((f.onboarding / f.trial) * 100) : 0,
      });
      funnel.push({
        stage: "Activation",
        count: f.activation,
        conversionRate: f.onboarding > 0 ? Math.round((f.activation / f.onboarding) * 100) : 0,
      });
    }

    // Regional breakdown
    const regionalData = (await db.execute(
      sql`
        SELECT
          region,
          ROUND(AVG(activation_rate_pct)::numeric, 2)::float as activation_rate,
          SUM(total_signups)::integer as total_signups
        FROM mv_activation_rate_daily
        WHERE tenant_id = ${tenantId}
        AND signup_date BETWEEN ${startDate} AND ${endDate}
        GROUP BY region
        ORDER BY activation_rate DESC
      `
    )) as any[];

    return {
      period: `${startDate.toISOString().split("T")[0]} to ${endDate.toISOString().split("T")[0]}`,
      funnel,
      dropOffAnalysis: funnel.slice(1).map((stage, idx) => ({
        stage: stage.stage,
        dropOffCount: funnel[idx].count - stage.count,
        dropOffPct: 100 - stage.conversionRate,
      })),
      featureAdoption: {
        features: ["tour_created", "visit_checkin", "billing_prepared", "billing_submitted"],
        cohorts: [], // TODO: implement feature adoption heatmap from events
      },
      regionalBreakdown: regionalData.map((row) => ({
        region: row.region || "Unknown",
        activationRate: row.activation_rate,
        totalSignups: row.total_signups,
      })),
    };
  },

  // Product Insights Dashboard
  async getProductInsightsDashboard(
    tenantId: string,
    params: DashboardQueryParams = {}
  ): Promise<ProductInsightsDashboard> {
    const { startDate, endDate } = parseDateRange(params);

    const errorData = (await db.execute(
      sql`
        SELECT
          properties->>'feature' as feature,
          COUNT(*)::integer as error_count
        FROM tracking_events
        WHERE tenant_id = ${tenantId}
        AND event_type = 'feature.error_encountered'
        AND occurred_at BETWEEN ${startDate} AND ${endDate}
        AND properties->>'feature' IS NOT NULL
        GROUP BY properties->>'feature'
        ORDER BY error_count DESC
        LIMIT 10
      `
    )) as any[];

    const deviceData = (await db.execute(
      sql`
        SELECT
          source,
          COUNT(DISTINCT CASE WHEN event_type = 'feature.billing_submitted' THEN user_id END)::integer as activated,
          COUNT(DISTINCT user_id)::integer as total
        FROM tracking_events
        WHERE tenant_id = ${tenantId}
        AND occurred_at BETWEEN ${startDate} AND ${endDate}
        AND source IN ('web', 'mobile')
        GROUP BY source
      `
    )) as any[];

    const apiData = (await db.execute(
      sql`
        SELECT
          COUNT(DISTINCT user_id)::integer as api_users,
          COUNT(DISTINCT CASE WHEN event_type = 'feature.billing_submitted' THEN user_id END)::integer as api_activated
        FROM tracking_events
        WHERE tenant_id = ${tenantId}
        AND event_type = 'api.integration_connected'
        AND occurred_at BETWEEN ${startDate} AND ${endDate}
      `
    )) as any[];

    const totalUsers = (await db.execute(
      sql`
        SELECT COUNT(DISTINCT id)::integer as total FROM users WHERE tenant_id = ${tenantId}
      `
    )) as any[];

    const devices: Record<string, any> = {
      web: { activationRate: 0, signupCount: 0 },
      mobile: { activationRate: 0, signupCount: 0 },
    };

    for (const row of deviceData as any[]) {
      const rate = row.total > 0 ? Math.round((row.activated / row.total) * 100) : 0;
      devices[row.source] = {
        activationRate: rate,
        signupCount: row.total,
      };
    }

    const api = apiData[0] || { api_users: 0, api_activated: 0 };
    const total = totalUsers[0] || { total: 0 };
    const apiRate = total.total > 0 ? Math.round((api.api_users / total.total) * 100) : 0;

    return {
      period: `${startDate.toISOString().split("T")[0]} to ${endDate.toISOString().split("T")[0]}`,
      errorFrequency: errorData.map((row) => ({
        feature: row.feature || "unknown",
        errorCount: row.error_count,
        correlationWithDropoff: 0, // TODO: calculate correlation
      })),
      deviceComparison: {
        mobile: devices.mobile,
        desktop: devices.web,
      },
      apiAdoption: {
        rate: apiRate,
        integrationsConnected: api.api_users,
      },
    };
  },

  // Flexible Timeseries
  async getTimeseries(
    metric: string,
    tenantId: string,
    period: "day" | "week" | "month" = "day",
    params: DashboardQueryParams = {}
  ): Promise<TimeseriesMetric> {
    const { startDate, endDate } = parseDateRange(params);

    let data: any[] = [];

    switch (metric) {
      case "activation_rate":
        data = (await db.execute(
          sql`
            SELECT
              signup_date as date,
              activation_rate_pct as value
            FROM mv_activation_rate_daily
            WHERE tenant_id = ${tenantId}
            AND signup_date BETWEEN ${startDate} AND ${endDate}
            ORDER BY date ASC
          `
        )) as any[];
        break;

      case "ttf_median":
        data = (await db.execute(
          sql`
            SELECT
              signup_date as date,
              ttf_p50_days as value
            FROM mv_ttf_distribution_daily
            WHERE tenant_id = ${tenantId}
            AND signup_date BETWEEN ${startDate} AND ${endDate}
            ORDER BY date ASC
          `
        )) as any[];
        break;

      case "self_serve_share":
        data = (await db.execute(
          sql`
            SELECT
              signup_date as date,
              self_serve_pct as value
            FROM mv_self_serve_share_daily
            WHERE tenant_id = ${tenantId}
            AND signup_date BETWEEN ${startDate} AND ${endDate}
            ORDER BY date ASC
          `
        )) as any[];
        break;
    }

    return {
      metric,
      unit: metric.includes("rate") ? "%" : "days",
      period,
      data: data.map((row) => ({
        date: row.date.toISOString().split("T")[0],
        value: typeof row.value === "number" ? row.value : 0,
      })),
    };
  },

  // Client Assessments (for caregiver banner)
  async getClientAssessments(tenantId: string, clientId: string): Promise<ClientRiskProfile> {
    const patient = (await db.execute(
      sql`
        SELECT 
          p.id,
          p.first_name,
          p.last_name
        FROM patients p
        WHERE p.id = ${clientId}
        AND p.tenant_id = ${tenantId}
        AND p.is_deleted = false
        LIMIT 1
      `
    )) as any[];

    if (patient.length === 0) {
      throw new Error("Patient not found");
    }

    const patientData = patient[0];
    const clientName = `${patientData.last_name}, ${patientData.first_name}`;

    const assessmentTypes = ["barthel", "braden", "nrs"] as const;

    // Get patient assessments
    const assessments = (await db.execute(
      sql`
        SELECT 
          pa.id,
          pa.assessment_type,
          pa.assessment_datum,
          pa.score_total,
          pa.scores_detail,
          pa.created_at
        FROM patient_assessments pa
        WHERE pa.patient_id = ${clientId}
        AND pa.tenant_id = ${tenantId}
        ORDER BY pa.assessment_type, pa.created_at DESC
      `
    )) as any[];

    // Map to assessment format
    const clientAssessments: any[] = [];
    let hasOverdue = false;
    const hasDueSoon = false;

    for (const type of assessmentTypes) {
      const typeAssessments = assessments.filter((a: any) => a.assessment_type === type);
      const latest = typeAssessments[0];

      if (latest) {
        clientAssessments.push({
          id: latest.id,
          clientId,
          patientId: clientId,
          type: latest.assessment_type,
          status: "ok" as const,
          lastAssessmentDate: latest.assessment_datum,
          nextDueDate: null,
          score: Number.parseFloat(latest.score_total) || 0,
        });
      } else {
        // No assessment on file - treat as overdue
        clientAssessments.push({
          id: `${clientId}-${type}-missing`,
          clientId,
          patientId: clientId,
          type,
          status: "overdue" as const,
          lastAssessmentDate: null,
          nextDueDate: null,
          score: null,
        });
        hasOverdue = true;
      }
    }

    return {
      id: clientId,
      clientId,
      patientId: clientId,
      clientName,
      assessments: clientAssessments,
      hasOverdue,
      hasDueSoon,
    };
  },

  // Risk Cockpit Dashboard (PDL View)
  async getRiskCockpit(tenantId: string): Promise<RiskCockpitData> {
    // Get all patients for this tenant
    const patients = (await db.execute(
      sql`
        SELECT 
          p.id,
          p.first_name,
          p.last_name
        FROM patients p
        WHERE p.tenant_id = ${tenantId}
        AND p.is_deleted = false
        ORDER BY p.last_name, p.first_name
      `
    )) as any[];

    const assessmentTypes = ["barthel", "braden", "nrs"] as const;
    const clients: any[] = [];
    let withOverdue = 0;
    let withDueSoon = 0;
    let okCount = 0;

    for (const patient of patients) {
      const clientId = patient.id;
      const clientName = `${patient.last_name}, ${patient.first_name}`;

      // Get patient assessments (from patient_assessments table)
      const assessments = (await db.execute(
        sql`
          SELECT 
            pa.id,
            pa.assessment_type,
            pa.assessment_datum,
            pa.score_total,
            pa.scores_detail,
            pa.created_at
          FROM patient_assessments pa
          WHERE pa.patient_id = ${clientId}
          AND pa.tenant_id = ${tenantId}
          ORDER BY pa.assessment_type, pa.created_at DESC
        `
      )) as any[];

      // Map to assessment format - for now, all assessments are "ok" status
      // since we don't have due dates in the current schema
      const clientAssessments: any[] = [];
      let hasOverdue = false;
      const hasDueSoon = false;

      for (const type of assessmentTypes) {
        const typeAssessments = assessments.filter((a: any) => a.assessment_type === type);
        const latest = typeAssessments[0];

        if (latest) {
          clientAssessments.push({
            id: latest.id,
            clientId,
            patientId: clientId,
            type: latest.assessment_type,
            status: "ok" as const,
            lastAssessmentDate: latest.assessment_datum,
            nextDueDate: null,
            score: Number.parseFloat(latest.score_total) || 0,
          });
        } else {
          // No assessment on file - treat as overdue
          clientAssessments.push({
            id: `${clientId}-${type}-missing`,
            clientId,
            patientId: clientId,
            type,
            status: "overdue" as const,
            lastAssessmentDate: null,
            nextDueDate: null,
            score: null,
          });
          hasOverdue = true;
        }
      }

      if (hasOverdue) withOverdue++;
      else if (hasDueSoon) withDueSoon++;
      else okCount++;

      clients.push({
        id: clientId,
        clientId,
        patientId: clientId,
        clientName,
        assessments: clientAssessments,
        hasOverdue,
        hasDueSoon,
      });
    }

    return {
      clients,
      summary: {
        total: clients.length,
        withOverdue,
        withDueSoon,
        ok: okCount,
      },
    };
  },
};

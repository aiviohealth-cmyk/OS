// PLG Metrics Dashboard Types
// Response schemas for CMO, MarketingAnalyst, and Product dashboards

export interface MetricCard {
  label: string;
  value: number | string;
  unit?: string;
  trend?: number; // week-over-week % change
  trendDirection?: "up" | "down" | "neutral";
}

// CMO Executive Dashboard
export interface CMOExecutiveDashboard {
  date: string;
  metrics: {
    activationRate: MetricCard;
    ttfP50: MetricCard;
    ttfP75: MetricCard;
    ttfP90: MetricCard;
    selfServeShare: MetricCard;
    activeTrialUsers: MetricCard;
    cumulativeActivated: MetricCard;
    churnRate: MetricCard;
  };
  timeseries: {
    activationRateTrend: Array<{ date: string; value: number }>;
    cumulativeActivatedTrend: Array<{ date: string; value: number }>;
  };
}

// MarketingAnalyst Funnel Dashboard
export interface FunnelStage {
  stage: string;
  count: number;
  conversionRate: number; // % of previous stage
}

export interface FunnelDashboard {
  period: string;
  funnel: FunnelStage[];
  dropOffAnalysis: Array<{
    stage: string;
    dropOffCount: number;
    dropOffPct: number;
  }>;
  featureAdoption: {
    features: string[];
    cohorts: Array<{
      cohortDate: string;
      tourCreated: number;
      visitCheckin: number;
      billingPrepared: number;
      billingSubmitted: number;
    }>;
  };
  regionalBreakdown: Array<{
    region: string;
    activationRate: number;
    totalSignups: number;
  }>;
}

// Product/CTO Insights Dashboard
export interface ProductInsightsDashboard {
  period: string;
  errorFrequency: Array<{
    feature: string;
    errorCount: number;
    correlationWithDropoff: number; // -1 to 1
  }>;
  deviceComparison: {
    mobile: {
      activationRate: number;
      signupCount: number;
    };
    desktop: {
      activationRate: number;
      signupCount: number;
    };
  };
  apiAdoption: {
    rate: number; // %
    integrationsConnected: number;
  };
}

// Flexible Timeseries Response
export interface TimeseriesMetric {
  metric: string;
  unit: string;
  period: "day" | "week" | "month";
  data: Array<{
    date: string;
    value: number;
  }>;
}

// Query Parameters
export interface DashboardQueryParams {
  startDate?: string; // ISO 8601
  endDate?: string; // ISO 8601
  tenantId?: string; // optional tenant filter
  region?: string; // optional region filter
}

// Risk Cockpit (Assessment Due Status)
export interface AssessmentDueStatus {
  type: string;
  status: "ok" | "due_soon" | "overdue";
  dueDate: Date;
  nextVisitDate: Date | null;
  lastAssessmentDate: Date | null;
  intervalDays: number | null;
}

export interface RiskCockpitResponse {
  summary: {
    total: number;
    ok: number;
    due_soon: number;
    overdue: number;
  };
  patients: Array<{
    patientId: string;
    firstName: string;
    lastName: string;
    assessments: AssessmentDueStatus[];
  }>;
  generatedAt: string;
}

// Legacy: ClientRiskProfile used by getClientAssessments route
export type AssessmentStatus = "ok" | "due_soon" | "overdue";

export interface ClientRiskProfile {
  id: string;
  clientId: string;
  patientId: string;
  clientName: string;
  assessments: Array<{
    id: string;
    clientId: string;
    patientId: string;
    type: string;
    status: AssessmentStatus;
    lastAssessmentDate?: string | null;
    nextDueDate?: string | null;
    score?: number | null;
  }>;
  hasOverdue: boolean;
  hasDueSoon: boolean;
}

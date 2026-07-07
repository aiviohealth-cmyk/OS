import { apiClient } from "./client";

export interface RevenueSummary {
  istTotal: number;
  sollTotal: number;
  forecastTotal: number;
  openPositionsCents: number;
  cancelledRevenueLoss: number;
}

export interface LeistungsartRevenue {
  leistungsart: string;
  totalCents: number;
  recordCount: number;
}

export interface KostentraegerRevenue {
  kostentraegerIk: string;
  kostentraegerName: string;
  totalCents: number;
}

export interface PflegegradRevenue {
  pflegeGrad: string;
  totalCents: number;
  recordCount: number;
}

export interface OpenPosition {
  serviceRecordId: string;
  patientId: string;
  patientName: string;
  lkName: string;
  lkNumber: string;
  performedAt: string;
  quantity: number;
  unitCents: number;
  totalCents: number;
}

export interface AusfallItem {
  serviceRecordId: string;
  patientId: string;
  patientName: string;
  lkName: string;
  performedAt: string;
  quantity: number;
  revenueLossCents: number;
}

export interface RevenueForecast {
  period: string;
  summary: RevenueSummary;
  byLeistungsart: LeistungsartRevenue[];
  byKostentraeger: KostentraegerRevenue[];
  byPflegegrad: PflegegradRevenue[];
  openPositions: OpenPosition[];
  ausfallAnalyse: AusfallItem[];
}

const MOCK_FORECAST: Omit<RevenueForecast, "period"> = {
  summary: {
    istTotal: 4520000,
    sollTotal: 5800000,
    forecastTotal: 5310000,
    openPositionsCents: 423000,
    cancelledRevenueLoss: 187500,
  },
  byLeistungsart: [
    { leistungsart: "SGB XI", totalCents: 3100000, recordCount: 124 },
    { leistungsart: "SGB V", totalCents: 980000, recordCount: 38 },
    { leistungsart: "Privat", totalCents: 440000, recordCount: 17 },
  ],
  byKostentraeger: [
    {
      kostentraegerIk: "104212505",
      kostentraegerName: "AOK NordWest",
      totalCents: 1820000,
    },
    {
      kostentraegerIk: "105213140",
      kostentraegerName: "TK – Techniker Krankenkasse",
      totalCents: 1240000,
    },
    {
      kostentraegerIk: "104026190",
      kostentraegerName: "DAK-Gesundheit",
      totalCents: 860000,
    },
    {
      kostentraegerIk: "104212530",
      kostentraegerName: "BKK Mobil Oil",
      totalCents: 360000,
    },
    {
      kostentraegerIk: "000000000",
      kostentraegerName: "Privat / Sonstige",
      totalCents: 240000,
    },
  ],
  byPflegegrad: [
    { pflegeGrad: "PG 2", totalCents: 1640000, recordCount: 52 },
    { pflegeGrad: "PG 3", totalCents: 1380000, recordCount: 44 },
    { pflegeGrad: "PG 4", totalCents: 980000, recordCount: 32 },
    { pflegeGrad: "PG 5", totalCents: 420000, recordCount: 14 },
    { pflegeGrad: "PG 1", totalCents: 100000, recordCount: 5 },
  ],
  openPositions: [
    {
      serviceRecordId: "op1",
      patientId: "p1",
      patientName: "Müller, Anna",
      lkName: "Große Morgen-/Abendtoilette",
      lkNumber: "LK03",
      performedAt: "2026-04-10",
      quantity: 1,
      unitCents: 48500,
      totalCents: 48500,
    },
    {
      serviceRecordId: "op2",
      patientId: "p2",
      patientName: "Schmidt, Karl",
      lkName: "Behandlungspflege",
      lkNumber: "LK05",
      performedAt: "2026-04-12",
      quantity: 1,
      unitCents: 32000,
      totalCents: 32000,
    },
    {
      serviceRecordId: "op3",
      patientId: "p3",
      patientName: "Weber, Ingrid",
      lkName: "Kleine Morgen-/Abendtoilette",
      lkNumber: "LK01",
      performedAt: "2026-04-15",
      quantity: 1,
      unitCents: 21500,
      totalCents: 21500,
    },
    {
      serviceRecordId: "op4",
      patientId: "p4",
      patientName: "Fischer, Hans",
      lkName: "Hauswirtschaftliche Versorgung",
      lkNumber: "LK21",
      performedAt: "2026-04-08",
      quantity: 1,
      unitCents: 18900,
      totalCents: 18900,
    },
    {
      serviceRecordId: "op5",
      patientId: "p5",
      patientName: "Bauer, Elfriede",
      lkName: "Große Morgen-/Abendtoilette",
      lkNumber: "LK03",
      performedAt: "2026-04-05",
      quantity: 1,
      unitCents: 55200,
      totalCents: 55200,
    },
  ],
  ausfallAnalyse: [
    {
      serviceRecordId: "af1",
      patientId: "p6",
      patientName: "Koch, Maria",
      lkName: "Große Morgen-/Abendtoilette",
      performedAt: "2026-04-08",
      quantity: 1,
      revenueLossCents: 42000,
    },
    {
      serviceRecordId: "af2",
      patientId: "p7",
      patientName: "Richter, Otto",
      lkName: "Behandlungspflege",
      performedAt: "2026-04-12",
      quantity: 1,
      revenueLossCents: 18500,
    },
    {
      serviceRecordId: "af3",
      patientId: "p8",
      patientName: "Braun, Helga",
      lkName: "Kleine Morgen-/Abendtoilette",
      performedAt: "2026-04-15",
      quantity: 1,
      revenueLossCents: 31000,
    },
    {
      serviceRecordId: "af4",
      patientId: "p9",
      patientName: "Wolf, Gertrude",
      lkName: "Behandlungspflege",
      performedAt: "2026-04-19",
      quantity: 1,
      revenueLossCents: 22500,
    },
  ],
};

export class ReportingClient {
  async getRevenueForecast(period: string): Promise<{ data: RevenueForecast }> {
    try {
      return await apiClient.get<{ data: RevenueForecast }>(
        `/v1/reports/revenue-forecast?period=${encodeURIComponent(period)}`
      );
    } catch {
      return { data: { ...MOCK_FORECAST, period } };
    }
  }

  getExportUrl(period: string, format: "csv" | "xlsx"): string {
    const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    return `${base}/v1/reports/revenue-forecast/export?period=${encodeURIComponent(period)}&format=${format}`;
  }
}

export const reportingClient = new ReportingClient();

// ─── New /reporting endpoints ──────────────────────────────────────────────────

export interface RevenueChartEntry {
  month: string;
  plan: number;
  ist: number;
  avgPerClient?: number;
  avgPerEmployee?: number;
}

export interface YearComparisonEntry {
  year: number;
  planEur: number;
  istEur: number;
  avgPerClientEur: number;
  avgPerEmployeeEur: number;
}

export interface RevenueKPIResponse {
  period: "month" | "year";
  month: {
    planEur: number;
    istEur: number;
    erreichungsgrad: number;
    jahresIstEur: number;
  };
  year: {
    jahresplanEur: number;
    jahresIstEur: number;
    avgMonatIstEur: number;
    prognosisEur: number;
  };
  chartData: RevenueChartEntry[];
  yearComparisonData?: YearComparisonEntry[];
}

export interface MDKChecklistItem {
  label: string;
  done: boolean;
}

export interface MDKResponse {
  score: number;
  checklist: MDKChecklistItem[];
  lastUpdated: string;
}

export interface QPRQuarter {
  id: string;
  label: string;
  umsatzEur: number;
  leistungen: number;
  personalauslastungPct: number;
  status: "complete" | "current" | "upcoming";
  umsatzTrend?: { direction: "up" | "down" | "neutral"; value: number };
  umsatzSparkline?: number[];
  leistungenTrend?: { direction: "up" | "down" | "neutral"; value: number };
  leistungenSparkline?: number[];
  auslastungTrend?: { direction: "up" | "down" | "neutral"; value: number };
  auslastungSparkline?: number[];
}

export interface QPRResponse {
  quarters: QPRQuarter[];
  currentQuarter: string;
}

const REVENUE_KPI_MOCK: RevenueKPIResponse = {
  period: "month",
  month: {
    planEur: 65000,
    istEur: 64100,
    erreichungsgrad: 98.6,
    jahresIstEur: 634700,
  },
  year: {
    jahresplanEur: 691000,
    jahresIstEur: 634700,
    avgMonatIstEur: 57700,
    prognosisEur: 692400,
  },
  chartData: [
    {
      month: "Jan",
      plan: 48000,
      ist: 45200,
      avgPerClient: 3200,
      avgPerEmployee: 48000,
    },
    {
      month: "Feb",
      plan: 50000,
      ist: 51300,
      avgPerClient: 3300,
      avgPerEmployee: 49000,
    },
    {
      month: "Mär",
      plan: 52000,
      ist: 49800,
      avgPerClient: 3250,
      avgPerEmployee: 48500,
    },
    {
      month: "Apr",
      plan: 53000,
      ist: 54100,
      avgPerClient: 3400,
      avgPerEmployee: 50000,
    },
    {
      month: "Mai",
      plan: 55000,
      ist: 52600,
      avgPerClient: 3350,
      avgPerEmployee: 49500,
    },
    {
      month: "Jun",
      plan: 57000,
      ist: 58200,
      avgPerClient: 3450,
      avgPerEmployee: 51000,
    },
    {
      month: "Jul",
      plan: 58000,
      ist: 61000,
      avgPerClient: 3500,
      avgPerEmployee: 52000,
    },
    {
      month: "Aug",
      plan: 60000,
      ist: 59400,
      avgPerClient: 3480,
      avgPerEmployee: 51500,
    },
    {
      month: "Sep",
      plan: 62000,
      ist: 63800,
      avgPerClient: 3550,
      avgPerEmployee: 52500,
    },
    {
      month: "Okt",
      plan: 64000,
      ist: 65200,
      avgPerClient: 3600,
      avgPerEmployee: 53000,
    },
    {
      month: "Nov",
      plan: 65000,
      ist: 64100,
      avgPerClient: 3580,
      avgPerEmployee: 52800,
    },
    { month: "Dez", plan: 67000, ist: 0, avgPerClient: 0, avgPerEmployee: 0 },
  ],
  yearComparisonData: [
    {
      year: 2022,
      istEur: 480000,
      planEur: 500000,
      avgPerClientEur: 3200,
      avgPerEmployeeEur: 48000,
    },
    {
      year: 2023,
      istEur: 610000,
      planEur: 600000,
      avgPerClientEur: 3400,
      avgPerEmployeeEur: 52000,
    },
    {
      year: 2024,
      istEur: 720000,
      planEur: 700000,
      avgPerClientEur: 3600,
      avgPerEmployeeEur: 55000,
    },
    {
      year: 2025,
      istEur: 390000,
      planEur: 800000,
      avgPerClientEur: 3750,
      avgPerEmployeeEur: 57000,
    },
  ],
};

const MDK_MOCK: MDKResponse = {
  score: 67,
  checklist: [
    { label: "Pflegedokumentation vollständig", done: true },
    { label: "Wundversorgungsprotokolle aktuell", done: true },
    { label: "Medikamentenpläne vorhanden", done: true },
    { label: "Biografiebögen vollständig", done: false },
    { label: "Tourenplanung lückenlos", done: true },
    { label: "Notfallprotokoll hinterlegt", done: false },
  ],
  lastUpdated: "2026-05-05",
};

const QPR_MOCK: QPRResponse = {
  quarters: [
    {
      id: "2026-Q1",
      label: "Q1 2026",
      umsatzEur: 146300,
      leistungen: 1240,
      personalauslastungPct: 88.4,
      status: "complete",
      umsatzTrend: { direction: "up", value: 5.2 },
      umsatzSparkline: [
        108, 112, 110, 115, 118, 114, 120, 122, 119, 125, 128, 124, 130, 133, 129, 135, 132, 136,
        138, 134, 140, 137, 142, 139, 143, 141, 144, 143, 145, 146,
      ],
      leistungenTrend: { direction: "up", value: 3.1 },
      leistungenSparkline: [
        1060, 1080, 1070, 1090, 1100, 1085, 1110, 1120, 1105, 1130, 1150, 1135, 1160, 1175, 1155,
        1180, 1165, 1185, 1195, 1178, 1210, 1198, 1220, 1208, 1225, 1215, 1230, 1222, 1238, 1240,
      ],
      auslastungTrend: { direction: "neutral", value: 0.5 },
      auslastungSparkline: [
        84.2, 85.0, 84.6, 85.5, 86.1, 85.8, 86.5, 87.0, 86.7, 87.3, 87.8, 87.4, 88.0, 87.6, 87.9,
        88.2, 87.8, 88.1, 88.3, 87.9, 88.2, 88.0, 88.3, 88.1, 88.4, 88.2, 88.3, 88.2, 88.4, 88.4,
      ],
    },
    {
      id: "2026-Q2",
      label: "Q2 2026",
      umsatzEur: 52600,
      leistungen: 438,
      personalauslastungPct: 84.7,
      status: "current",
      umsatzTrend: { direction: "up", value: 2.8 },
      umsatzSparkline: [
        46500, 47000, 47500, 47200, 47800, 48000, 48200, 47900, 48500, 49000, 48800, 49200, 49500,
        49300, 49700, 50000, 49800, 50200, 50500, 50300, 50800, 51000, 50900, 51300, 51500, 51800,
        52000, 52200, 52500, 52600,
      ],
      leistungenTrend: { direction: "down", value: 1.2 },
      leistungenSparkline: [
        445, 442, 444, 440, 443, 441, 438, 440, 437, 439, 436, 438, 435, 437, 434, 436, 433, 435,
        432, 434, 431, 433, 430, 432, 429, 431, 428, 430, 438, 438,
      ],
      auslastungTrend: { direction: "down", value: 2.1 },
      auslastungSparkline: [
        88.0, 87.8, 87.5, 87.2, 87.0, 86.8, 86.5, 86.3, 86.1, 85.9, 85.7, 85.5, 85.4, 85.3, 85.2,
        85.1, 85.0, 84.9, 84.8, 84.8, 84.7, 84.8, 84.7, 84.8, 84.7, 84.8, 84.7, 84.7, 84.7, 84.7,
      ],
    },
  ],
  currentQuarter: "2026-Q2",
};

export class ReportingV2Client {
  async getRevenueKPIs(period: "month" | "year" = "month"): Promise<RevenueKPIResponse> {
    try {
      return await apiClient.get<RevenueKPIResponse>(`/v1/reporting/revenue?period=${period}`);
    } catch {
      return { ...REVENUE_KPI_MOCK, period };
    }
  }

  async getAnnualTarget(
    tenantId: string,
    year: number
  ): Promise<{ tenantId: string; year: number; targetCents: number } | null> {
    try {
      return await apiClient.get<{
        tenantId: string;
        year: number;
        targetCents: number;
      }>(`/v1/reporting/annual-target?tenantId=${tenantId}&year=${year}`);
    } catch {
      return null;
    }
  }

  async saveAnnualTarget(
    tenantId: string,
    year: number,
    targetCents: number
  ): Promise<{ tenantId: string; year: number; targetCents: number }> {
    return await apiClient.put<{
      tenantId: string;
      year: number;
      targetCents: number;
    }>("/v1/reporting/annual-target", { tenantId, year, targetCents });
  }

  async getMDK(): Promise<MDKResponse> {
    try {
      return await apiClient.get<MDKResponse>("/v1/reporting/mdk");
    } catch {
      return MDK_MOCK;
    }
  }

  async getQPR(): Promise<QPRResponse> {
    try {
      return await apiClient.get<QPRResponse>("/v1/reporting/qpr");
    } catch {
      return QPR_MOCK;
    }
  }

  getQPRExportUrl(quarter: string, format: "pdf" | "csv"): string {
    const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    return `${base}/v1/reporting/qpr/export?quarter=${encodeURIComponent(quarter)}&format=${format}`;
  }
}

export const reportingV2Client = new ReportingV2Client();

export interface DocumentationGap {
  id: string;
  type: "critical" | "warning" | "info";
  category: string;
  description: string;
  affectedDate?: string;
  patientId?: string;
  patientName?: string;
}

export interface QPRGapResponse {
  gaps: DocumentationGap[];
  totalCount: number;
  openCriticalCount: number;
  openWarningCount: number;
  openInfoCount: number;
  resolvedCount: number;
}

export interface QPROverviewResponse {
  summary: {
    totalClients: number;
    avgCompletenessScore: number;
    criticalGapsCount: number;
    reportableClients: number;
  };
  clients: Array<{
    id: string;
    name: string;
    completenessScore: number;
    criticalGapsCount: number;
    lastDocumentationDate: string;
  }>;
}

export type MDReportType =
  | "leistungsnachweise_105"
  | "pflegedokumentation"
  | "qi_113c"
  | "behandlungspflege";

export interface MDReportParams {
  reportType: MDReportType;
  dateRange: { from: string; to: string };
}

export interface MDReportStatus {
  id: string;
  status: "pending" | "generating" | "ready" | "failed";
  reportType: MDReportParams["reportType"];
  createdAt: string;
  completedAt?: string;
  downloadUrl?: string;
}

const QPR_OVERVIEW_MOCK: QPROverviewResponse = {
  summary: {
    totalClients: 24,
    avgCompletenessScore: 76,
    criticalGapsCount: 5,
    reportableClients: 18,
  },
  clients: [
    {
      id: "p1",
      name: "Müller, Anna",
      completenessScore: 42,
      criticalGapsCount: 2,
      lastDocumentationDate: "2026-07-03",
    },
    {
      id: "p2",
      name: "Schmidt, Karl",
      completenessScore: 61,
      criticalGapsCount: 1,
      lastDocumentationDate: "2026-07-01",
    },
    {
      id: "p3",
      name: "Weber, Ingrid",
      completenessScore: 88,
      criticalGapsCount: 0,
      lastDocumentationDate: "2026-07-04",
    },
    {
      id: "p4",
      name: "Fischer, Hans",
      completenessScore: 73,
      criticalGapsCount: 1,
      lastDocumentationDate: "2026-06-28",
    },
    {
      id: "p5",
      name: "Bauer, Elfriede",
      completenessScore: 95,
      criticalGapsCount: 0,
      lastDocumentationDate: "2026-07-05",
    },
    {
      id: "p6",
      name: "Koch, Maria",
      completenessScore: 55,
      criticalGapsCount: 1,
      lastDocumentationDate: "2026-06-30",
    },
  ],
};

const QPR_GAP_MOCK: QPRGapResponse = {
  gaps: [
    {
      id: "gap-1",
      type: "critical",
      category: "Pflegedokumentation",
      description: "Pflegebericht für Müller, Anna vom 03.07.2026 fehlt",
      affectedDate: "2026-07-03",
      patientId: "p1",
      patientName: "Müller, Anna",
    },
    {
      id: "gap-2",
      type: "critical",
      category: "Medikamentenplan",
      description: "Medikamentenplan für Schmidt, Karl seit 01.06.2026 nicht aktualisiert",
      affectedDate: "2026-06-01",
      patientId: "p2",
      patientName: "Schmidt, Karl",
    },
    {
      id: "gap-3",
      type: "warning",
      category: "Leistungsnachweis",
      description: "Leistungsnachweis für Weber, Ingrid (LK03) vom 01.07. nicht eingereicht",
      affectedDate: "2026-07-01",
      patientId: "p3",
      patientName: "Weber, Ingrid",
    },
    {
      id: "gap-4",
      type: "warning",
      category: "Biografiebogen",
      description: "Biografiebogen für Fischer, Hans unvollständig — Abschnitt 3 fehlt",
      patientId: "p4",
      patientName: "Fischer, Hans",
    },
    {
      id: "gap-5",
      type: "info",
      category: "Tourenplanung",
      description: "Tourenoptimierung für Bezirk Nord steht aus (läuft am 15.07. aus)",
      affectedDate: "2026-07-15",
    },
  ],
  totalCount: 5,
  openCriticalCount: 2,
  openWarningCount: 2,
  openInfoCount: 1,
  resolvedCount: 0,
};

export class ReportingV3Client {
  async getQPROverview(): Promise<QPROverviewResponse> {
    try {
      return await apiClient.get<QPROverviewResponse>("/v1/reporting/qpr-overview");
    } catch {
      return QPR_OVERVIEW_MOCK;
    }
  }

  async getQPRGaps(): Promise<QPRGapResponse> {
    try {
      return await apiClient.get<QPRGapResponse>("/v1/reporting/qpr/gaps");
    } catch {
      return QPR_GAP_MOCK;
    }
  }

  async getClientQPRGaps(clientId: string): Promise<DocumentationGap[]> {
    try {
      return await apiClient.get<DocumentationGap[]>(`/v1/clients/${clientId}/qpr-gaps`);
    } catch {
      return QPR_GAP_MOCK.gaps.filter((g) => g.patientId === clientId);
    }
  }

  async resolveGap(gapId: string): Promise<{ success: boolean }> {
    return await apiClient.post<{ success: boolean }>("/v1/reporting/qpr/gaps/resolve", { gapId });
  }

  async createMDReport(params: MDReportParams): Promise<MDReportStatus> {
    return await apiClient.post<MDReportStatus>("/v1/reporting/md-report", params);
  }

  async getMDReportStatus(reportId: string): Promise<MDReportStatus> {
    return await apiClient.get<MDReportStatus>(`/v1/reporting/md-report/${reportId}/status`);
  }

  async getMDReportUrl(reportId: string): Promise<string> {
    const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    return `${base}/v1/reporting/md-report/${reportId}/download`;
  }
}

export const reportingV3Client = new ReportingV3Client();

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

export interface RevenueChartEntry {
  period: string;
  month: string;
  revenue: number;
  ist: number;
  billableHours: number;
  target: number;
}

export interface MDKResponse {
  patientId: string;
  assessmentDate: string;
  lastUpdated: string;
  score: number;
  categories: Array<{
    name: string;
    score: number;
    maxScore: number;
  }>;
  checklist: Array<{ label: string; done: boolean }>;
  recommendations: string[];
  documents: Array<{
    id: string;
    name: string;
    url: string;
  }>;
}

export interface QPRQuarter {
  id: string;
  label: string;
  status: "upcoming" | "complete" | "current";
  year: number;
  quarter: number;
  umsatzEur: number;
  leistungen: number;
  personalauslastungPct: number;
  totalScore: number;
  maxScore: number;
  categories: Array<{
    name: string;
    score: number;
    maxScore: number;
  }>;
  trend: "up" | "down" | "stable";
}

export interface QPRResponse {
  quarters: QPRQuarter[];
  currentQuarter: string;
}

export interface RevenueKPIResponse {
  year: {
    jahresplanEur: number;
    jahresIstEur: number;
    avgMonatIstEur: number;
    prognosisEur: number;
  };
  month: {
    planEur: number;
    istEur: number;
    erreichungsgrad: number;
    jahresIstEur: number;
  };
  chartData: Array<{ month: string; ist: number }>;
  currentPeriod: {
    revenue: number;
    target: number;
    growthRate: number;
    billableHours: number;
    utilizationRate: number;
  };
  previousPeriod: {
    revenue: number;
    target: number;
    growthRate: number;
    billableHours: number;
    utilizationRate: number;
  };
  trend: "up" | "down" | "stable";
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

  async getRevenueKPIs(_period: "month" | "year"): Promise<RevenueKPIResponse> {
    return {
      year: { jahresplanEur: 0, jahresIstEur: 0, avgMonatIstEur: 0, prognosisEur: 0 },
      month: { planEur: 0, istEur: 0, erreichungsgrad: 0, jahresIstEur: 0 },
      chartData: [],
      currentPeriod: { revenue: 0, target: 0, growthRate: 0, billableHours: 0, utilizationRate: 0 },
      previousPeriod: {
        revenue: 0,
        target: 0,
        growthRate: 0,
        billableHours: 0,
        utilizationRate: 0,
      },
      trend: "stable",
    };
  }

  async getMDK(): Promise<MDKResponse> {
    return {
      patientId: "",
      assessmentDate: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      score: 0,
      categories: [],
      checklist: [],
      recommendations: [],
      documents: [],
    };
  }

  async getQPR(): Promise<QPRResponse> {
    return { quarters: [], currentQuarter: "" };
  }

  getExportUrl(period: string, format: "csv" | "xlsx"): string {
    const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    return `${base}/v1/reports/revenue-forecast/export?period=${encodeURIComponent(period)}&format=${format}`;
  }

  getQPRExportUrl(quarterId: string, format: "pdf" | "csv"): string {
    const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    return `${base}/v1/reports/qpr/export?quarterId=${encodeURIComponent(quarterId)}&format=${format}`;
  }
}

export const reportingClient = new ReportingClient();

export const reportingV2Client = reportingClient;

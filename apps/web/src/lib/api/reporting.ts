import { apiClient } from "./client.js";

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
  id: string;
  patientId: string;
  patientName: string;
  lk: string;
  betragCents: number;
  faelligSince: string;
}

export interface AusfallItem {
  id: string;
  patientId: string;
  patientName: string;
  datum: string;
  grund: string;
  umsatzverlustCents: number;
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
    { kostentraegerIk: "104212505", kostentraegerName: "AOK NordWest", totalCents: 1820000 },
    { kostentraegerIk: "105213140", kostentraegerName: "TK – Techniker Krankenkasse", totalCents: 1240000 },
    { kostentraegerIk: "104026190", kostentraegerName: "DAK-Gesundheit", totalCents: 860000 },
    { kostentraegerIk: "104212530", kostentraegerName: "BKK Mobil Oil", totalCents: 360000 },
    { kostentraegerIk: "000000000", kostentraegerName: "Privat / Sonstige", totalCents: 240000 },
  ],
  byPflegegrad: [
    { pflegeGrad: "PG 2", totalCents: 1640000, recordCount: 52 },
    { pflegeGrad: "PG 3", totalCents: 1380000, recordCount: 44 },
    { pflegeGrad: "PG 4", totalCents: 980000, recordCount: 32 },
    { pflegeGrad: "PG 5", totalCents: 420000, recordCount: 14 },
    { pflegeGrad: "PG 1", totalCents: 100000, recordCount: 5 },
  ],
  openPositions: [
    { id: "op1", patientId: "p1", patientName: "Müller, Anna", lk: "LK 03", betragCents: 48500, faelligSince: "2026-04-10" },
    { id: "op2", patientId: "p2", patientName: "Schmidt, Karl", lk: "LK 05", betragCents: 32000, faelligSince: "2026-04-12" },
    { id: "op3", patientId: "p3", patientName: "Weber, Ingrid", lk: "LK 01", betragCents: 21500, faelligSince: "2026-04-15" },
    { id: "op4", patientId: "p4", patientName: "Fischer, Hans", lk: "LK 21", betragCents: 18900, faelligSince: "2026-04-08" },
    { id: "op5", patientId: "p5", patientName: "Bauer, Elfriede", lk: "LK 03", betragCents: 55200, faelligSince: "2026-04-05" },
  ],
  ausfallAnalyse: [
    { id: "af1", patientId: "p6", patientName: "Koch, Maria", datum: "2026-04-08", grund: "Krankenhausaufenthalt", umsatzverlustCents: 42000 },
    { id: "af2", patientId: "p7", patientName: "Richter, Otto", datum: "2026-04-12", grund: "Patientenabsage", umsatzverlustCents: 18500 },
    { id: "af3", patientId: "p8", patientName: "Braun, Helga", datum: "2026-04-15", grund: "Personalausfall", umsatzverlustCents: 31000 },
    { id: "af4", patientId: "p9", patientName: "Wolf, Gertrude", datum: "2026-04-19", grund: "Patientenabsage", umsatzverlustCents: 22500 },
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

import { apiClient } from "./client.js";

export interface ServiceTypeRevenue {
  type: "SGB_XI" | "SGB_V" | "PRIVAT";
  istCents: number;
  sollCents: number;
  forecastCents: number;
}

export interface KostentraegerRevenue {
  ik: string;
  name: string;
  istCents: number;
  sollCents: number;
  forecastCents: number;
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
  istUmsatzCents: number;
  sollUmsatzCents: number;
  forecastUmsatzCents: number;
  offenePositionenCents: number;
  offenePositionenCount: number;
  ausfallCents: number;
  byServiceType: ServiceTypeRevenue[];
  byKostentraeger: KostentraegerRevenue[];
  openPositions: OpenPosition[];
  ausfallItems: AusfallItem[];
}

const MOCK_FORECAST: RevenueForecast = {
  period: "",
  istUmsatzCents: 4520000,
  sollUmsatzCents: 5800000,
  forecastUmsatzCents: 5310000,
  offenePositionenCents: 423000,
  offenePositionenCount: 14,
  ausfallCents: 187500,
  byServiceType: [
    { type: "SGB_XI", istCents: 3100000, sollCents: 3900000, forecastCents: 3650000 },
    { type: "SGB_V", istCents: 980000, sollCents: 1200000, forecastCents: 1100000 },
    { type: "PRIVAT", istCents: 440000, sollCents: 700000, forecastCents: 560000 },
  ],
  byKostentraeger: [
    { ik: "104212505", name: "AOK NordWest", istCents: 1820000, sollCents: 2300000, forecastCents: 2100000 },
    { ik: "105213140", name: "TK – Techniker Krankenkasse", istCents: 1240000, sollCents: 1600000, forecastCents: 1480000 },
    { ik: "104026190", name: "DAK-Gesundheit", istCents: 860000, sollCents: 1050000, forecastCents: 970000 },
    { ik: "104212530", name: "BKK Mobil Oil", istCents: 360000, sollCents: 450000, forecastCents: 410000 },
    { ik: "000000000", name: "Privat / Sonstige", istCents: 240000, sollCents: 400000, forecastCents: 350000 },
  ],
  openPositions: [
    { id: "op1", patientId: "p1", patientName: "Müller, Anna", lk: "LK 03", betragCents: 48500, faelligSince: "2026-04-10" },
    { id: "op2", patientId: "p2", patientName: "Schmidt, Karl", lk: "LK 05", betragCents: 32000, faelligSince: "2026-04-12" },
    { id: "op3", patientId: "p3", patientName: "Weber, Ingrid", lk: "LK 01", betragCents: 21500, faelligSince: "2026-04-15" },
    { id: "op4", patientId: "p4", patientName: "Fischer, Hans", lk: "LK 21", betragCents: 18900, faelligSince: "2026-04-08" },
    { id: "op5", patientId: "p5", patientName: "Bauer, Elfriede", lk: "LK 03", betragCents: 55200, faelligSince: "2026-04-05" },
  ],
  ausfallItems: [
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
      // Return mock data when backend is not yet available
      return { data: { ...MOCK_FORECAST, period } };
    }
  }

  getExportUrl(period: string, format: "csv" | "xlsx"): string {
    const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
    return `${base}/v1/reports/revenue-forecast/export?period=${encodeURIComponent(period)}&format=${format}`;
  }
}

export const reportingClient = new ReportingClient();

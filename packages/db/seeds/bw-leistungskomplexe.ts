/**
 * Baden-Württemberg Leistungspakete (SGB XI) — LP01–LP12
 *
 * BW nutzt Leistungspakete statt einzelner LKs — eigenes Abrechnungsmodell (§89 SGB XI BW).
 * LP08 Medikamentengabe wird über SGB V (§37 Abs.2) abgerechnet.
 *
 * Grundlage: Vergütungsvereinbarung gemäß §89 SGB XI Baden-Württemberg,
 * Anlage Leistungspakete (LP). Pflegekassen BW / VDEK BW.
 *
 * Hinweis: BW-Leistungspakete fassen mehrere Einzelleistungen in gebündelte Pakete
 * zusammen. Preise sind Näherungswerte für 2026 — verbindliche Sätze können je
 * Pflegekasse und Vergütungsvereinbarung abweichen.
 */

export interface LeistungskomplexSeed {
  bundesland: string;
  lkNumber: string;
  name: string;
  description?: string;
  sgbType: "XI" | "V";
  basePriceCents: number;
  timeMinutes: number;
  pricingModel?: "fixed" | "per_minute";
}

export const bwLeistungskomplexe: LeistungskomplexSeed[] = [
  {
    bundesland: "BW",
    lkNumber: "LP01",
    name: "Einfache Körperpflege (Teilwäsche)",
    description: "Teilkörperwäsche, Gesicht und Hände, einfache Körperpflege",
    sgbType: "XI",
    basePriceCents: 1800,
    timeMinutes: 20,
    pricingModel: "fixed",
  },
  {
    bundesland: "BW",
    lkNumber: "LP02",
    name: "Umfassende Körperpflege (Ganzwäsche)",
    description: "Ganzkörperwäsche am Bett oder Waschbecken, umfassende Körperpflege",
    sgbType: "XI",
    basePriceCents: 3200,
    timeMinutes: 35,
    pricingModel: "fixed",
  },
  {
    bundesland: "BW",
    lkNumber: "LP03",
    name: "Vollbad / Dusche",
    description: "Vollbad in der Badewanne oder Dusche mit vollständiger Pflegeleistung",
    sgbType: "XI",
    basePriceCents: 4000,
    timeMinutes: 45,
    pricingModel: "fixed",
  },
  {
    bundesland: "BW",
    lkNumber: "LP04",
    name: "Hilfe bei Mobilisation und Lagerung",
    description: "Unterstützung bei Mobilisation, Transfers und Lagerungswechsel",
    sgbType: "XI",
    basePriceCents: 1500,
    timeMinutes: 15,
    pricingModel: "fixed",
  },
  {
    bundesland: "BW",
    lkNumber: "LP05",
    name: "Hilfe bei Ausscheidungen",
    description: "Hilfe bei der Ausscheidung inkl. Intimpflege und Inkontinenzversorgung",
    sgbType: "XI",
    basePriceCents: 1200,
    timeMinutes: 12,
    pricingModel: "fixed",
  },
  {
    bundesland: "BW",
    lkNumber: "LP06",
    name: "Hilfe bei der Nahrungsaufnahme",
    description: "Unterstützung und Beaufsichtigung bei der Nahrungsaufnahme",
    sgbType: "XI",
    basePriceCents: 1400,
    timeMinutes: 15,
    pricingModel: "fixed",
  },
  {
    bundesland: "BW",
    lkNumber: "LP07",
    name: "Sondenernährung (enterale Ernährung)",
    description: "Verabreichung enteraler Ernährung über PEG- oder nasogastrale Sonde",
    sgbType: "XI",
    basePriceCents: 1000,
    timeMinutes: 10,
    pricingModel: "fixed",
  },
  {
    bundesland: "BW",
    lkNumber: "LP08",
    name: "Medikamentengabe (oral/subcutan/inhalativ)",
    description: "Medikamentengabe oral, subcutan oder inhalativ — Abrechnung über SGB V §37 Abs.2",
    sgbType: "V",
    basePriceCents: 1200,
    timeMinutes: 10,
    pricingModel: "fixed",
  },
  {
    bundesland: "BW",
    lkNumber: "LP09",
    name: "Hauswirtschaftliche Grundleistung",
    description: "Grundlegende hauswirtschaftliche Leistungen (Reinigung, Ordnung)",
    sgbType: "XI",
    basePriceCents: 2500,
    timeMinutes: 30,
    pricingModel: "fixed",
  },
  {
    bundesland: "BW",
    lkNumber: "LP10",
    name: "Erweiterte hauswirtschaftliche Versorgung",
    description: "Erweiterte hauswirtschaftliche Versorgung inkl. Einkauf, Wäsche, Kochen",
    sgbType: "XI",
    basePriceCents: 3800,
    timeMinutes: 50,
    pricingModel: "fixed",
  },
  {
    bundesland: "BW",
    lkNumber: "LP11",
    name: "Betreuungsleistung (inkl. Demenzpatienten)",
    description: "Betreuungsleistung und soziale Teilhabe, insbesondere für Demenzpatienten",
    sgbType: "XI",
    basePriceCents: 2000,
    timeMinutes: 30,
    pricingModel: "fixed",
  },
  {
    bundesland: "BW",
    lkNumber: "LP12",
    name: "Beratungsbesuch §37 Abs. 3 SGB XI",
    description: "Pflegeberatungsbesuch gemäß §37 Abs. 3 SGB XI für Pflegegeldempfänger",
    sgbType: "XI",
    basePriceCents: 8500,
    timeMinutes: 30,
    pricingModel: "fixed",
  },
];

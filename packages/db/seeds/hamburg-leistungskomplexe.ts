/**
 * Hamburg Leistungskomplexe (SGB XI / SGB V) — HH01–HH07
 *
 * Hamburg nutzt Zeitwertsystem statt LK-Pauschalen. HH01-HH05 werden per Minute
 * abgerechnet (pricingModel: per_minute, basePriceCents = Preis pro Minute).
 * Qualifikationsstufen: HK = Hilfskraft, Pflegefachkraft = examiniert,
 * Fachkraft Behandlungspflege.
 *
 * Grundlage: Hamburger Vergütungsvereinbarung gemäß §89 SGB XI.
 * HH03 Behandlungspflege wird über SGB V §37 Abs.2 abgerechnet.
 *
 * Minutenpreise sind Näherungswerte für 2026. Die konkreten Stundensätze
 * (= basePriceCents × 60) ergeben: HK ~€33/h, Fachkraft ~€43/h,
 * Behandlungspflege ~€51/h, Hauswirtschaft ~€27/h, Betreuung ~€35/h.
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

export const hamburgLeistungskomplexe: LeistungskomplexSeed[] = [
  {
    bundesland: "HH",
    lkNumber: "HH01",
    name: "Pflegeleistung HK (Hilfskraft, per min)",
    description:
      "Grundpflege und hauswirtschaftliche Unterstützung durch Hilfskraft, Abrechnung per Minute",
    sgbType: "XI",
    basePriceCents: 55,
    timeMinutes: 0,
    pricingModel: "per_minute",
  },
  {
    bundesland: "HH",
    lkNumber: "HH02",
    name: "Pflegeleistung Pflegefachkraft (per min)",
    description: "Grundpflege durch examinierte Pflegefachkraft, Abrechnung per Minute",
    sgbType: "XI",
    basePriceCents: 72,
    timeMinutes: 0,
    pricingModel: "per_minute",
  },
  {
    bundesland: "HH",
    lkNumber: "HH03",
    name: "Behandlungspflege Fachkraft (per min)",
    description:
      "Behandlungspflege (SGB V §37 Abs.2) durch examinierte Pflegefachkraft, Abrechnung per Minute",
    sgbType: "V",
    basePriceCents: 85,
    timeMinutes: 0,
    pricingModel: "per_minute",
  },
  {
    bundesland: "HH",
    lkNumber: "HH04",
    name: "Hauswirtschaft (per min)",
    description:
      "Hauswirtschaftliche Versorgung (Reinigung, Einkauf, Wäsche, Kochen), Abrechnung per Minute",
    sgbType: "XI",
    basePriceCents: 45,
    timeMinutes: 0,
    pricingModel: "per_minute",
  },
  {
    bundesland: "HH",
    lkNumber: "HH05",
    name: "Betreuungsleistung (per min)",
    description: "Betreuungsleistung und soziale Teilhabe, Abrechnung per Minute",
    sgbType: "XI",
    basePriceCents: 58,
    timeMinutes: 0,
    pricingModel: "per_minute",
  },
  {
    bundesland: "HH",
    lkNumber: "HH06",
    name: "Hausbesuchspauschale",
    description: "Pauschale für jeden Hausbesuch (Wegepauschale, Festpreis)",
    sgbType: "XI",
    basePriceCents: 700,
    timeMinutes: 0,
    pricingModel: "fixed",
  },
  {
    bundesland: "HH",
    lkNumber: "HH07",
    name: "Beratungsbesuch §37 Abs. 3 SGB XI",
    description:
      "Pflegeberatungsbesuch gemäß §37 Abs. 3 SGB XI für Pflegegeldempfänger (Festpreis)",
    sgbType: "XI",
    basePriceCents: 9000,
    timeMinutes: 30,
    pricingModel: "fixed",
  },
];

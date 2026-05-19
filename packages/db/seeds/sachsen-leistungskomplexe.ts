/**
 * Sachsen Leistungskomplexe (SGB XI / SGB V) — SN01–SN14
 *
 * Sachsen nutzt ein standardisiertes LK-Katalogsystem mit leicht niedrigeren
 * Vergütungssätzen als westdeutsche Bundesländer (NRW, Hessen).
 *
 * Grundlage: Vergütungsvereinbarung gemäß §89 SGB XI Freistaat Sachsen.
 * Behandlungspflegeleistungen (SN08, SN09) werden über SGB V §37 Abs.2 abgerechnet.
 *
 * Preise sind Näherungswerte für 2026 — verbindliche Sätze können je Pflegekasse
 * und Vergütungsvereinbarung abweichen. Sachsen-spezifische Punktwerte und
 * Vergütungsrahmen werden durch die Sächsische Landesverbände verhandelt.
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

export const sachsenLeistungskomplexe: LeistungskomplexSeed[] = [
  {
    bundesland: "SN",
    lkNumber: "SN01",
    name: "Kleine Körperpflege",
    description: "Kleine Körperpflege mit Teilkörperwäsche (Gesicht, Hände, Intimbereich)",
    sgbType: "XI",
    basePriceCents: 1600,
    timeMinutes: 18,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN02",
    name: "Große Körperpflege (Ganzwäsche)",
    description: "Große Körperpflege mit Ganzkörperwäsche am Bett oder Waschbecken",
    sgbType: "XI",
    basePriceCents: 2800,
    timeMinutes: 32,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN03",
    name: "Vollbad / Dusche",
    description: "Vollbad in der Badewanne oder Dusche mit vollständiger Grundpflege",
    sgbType: "XI",
    basePriceCents: 3500,
    timeMinutes: 40,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN04",
    name: "Lagerung / Mobilisation",
    description: "Spezielle Lagerung, Positionswechsel und Unterstützung bei der Mobilisation",
    sgbType: "XI",
    basePriceCents: 1000,
    timeMinutes: 12,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN05",
    name: "Hilfe bei Ausscheidungen",
    description: "Hilfe bei der Ausscheidung inkl. Intimpflege und Inkontinenzversorgung",
    sgbType: "XI",
    basePriceCents: 900,
    timeMinutes: 10,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN06",
    name: "Hilfe bei der Nahrungsaufnahme",
    description: "Unterstützung und Beaufsichtigung bei der Nahrungsaufnahme",
    sgbType: "XI",
    basePriceCents: 1300,
    timeMinutes: 15,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN07",
    name: "Sondenkost (PEG)",
    description: "Verabreichung von Sondenkost über PEG- oder nasogastrale Sonde",
    sgbType: "XI",
    basePriceCents: 900,
    timeMinutes: 10,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN08",
    name: "Injektionen / Verbandswechsel",
    description: "Behandlungspflege: subkutane Injektion, einfacher Verbandswechsel (SGB V)",
    sgbType: "V",
    basePriceCents: 1400,
    timeMinutes: 15,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN09",
    name: "Wundversorgung komplex / Stoma",
    description: "Komplexe Wundversorgung, Stomaversorgung, Katheterisierung (SGB V)",
    sgbType: "V",
    basePriceCents: 2500,
    timeMinutes: 25,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN10",
    name: "Hauswirtschaft Grundleistung",
    description: "Grundlegende hauswirtschaftliche Leistungen (Reinigung, Ordnung, Müll)",
    sgbType: "XI",
    basePriceCents: 2000,
    timeMinutes: 25,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN11",
    name: "Hauswirtschaft erweitert",
    description: "Erweiterte hauswirtschaftliche Versorgung inkl. Einkauf, Wäsche, Mahlzeiten",
    sgbType: "XI",
    basePriceCents: 3200,
    timeMinutes: 45,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN12",
    name: "Betreuungsleistung",
    description: "Betreuungsleistung und soziale Teilhabe (30 Minuten)",
    sgbType: "XI",
    basePriceCents: 1600,
    timeMinutes: 30,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN13",
    name: "Hausbesuchspauschale",
    description: "Pauschale für jeden Hausbesuch (Wegepauschale)",
    sgbType: "XI",
    basePriceCents: 500,
    timeMinutes: 0,
    pricingModel: "fixed",
  },
  {
    bundesland: "SN",
    lkNumber: "SN14",
    name: "Beratungsbesuch §37 Abs. 3 SGB XI",
    description: "Pflegeberatungsbesuch gemäß §37 Abs. 3 SGB XI für Pflegegeldempfänger",
    sgbType: "XI",
    basePriceCents: 8000,
    timeMinutes: 30,
    pricingModel: "fixed",
  },
];

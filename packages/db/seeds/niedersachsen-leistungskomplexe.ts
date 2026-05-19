/**
 * Niedersachsen Leistungskomplexe (SGB XI / SGB V) — NI01–NI16
 *
 * Niedersachsen nutzt ein standardisiertes LK-Katalogsystem ähnlich NRW,
 * mit leicht abweichenden Vergütungssätzen. Vergütungsrahmen wird durch die
 * Niedersächsischen Landesverbände der Pflegekassen verhandelt.
 *
 * Grundlage: Vergütungsvereinbarung gemäß §89 SGB XI Niedersachsen,
 * Anlage Leistungskomplexe. VDEK Niedersachsen / LVK Niedersachsen.
 * Behandlungspflegeleistungen (NI09, NI10) werden über SGB V §37 Abs.2 abgerechnet.
 *
 * Preise sind Näherungswerte für 2026 — verbindliche Sätze können je Pflegekasse
 * und Vergütungsvereinbarung abweichen.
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

export const niedersachsenLeistungskomplexe: LeistungskomplexSeed[] = [
  {
    bundesland: "NI",
    lkNumber: "NI01",
    name: "Kleine Körperpflege (Teilwäsche)",
    description: "Kleine Körperpflege mit Teilkörperwäsche (Gesicht, Hände, Intimbereich)",
    sgbType: "XI",
    basePriceCents: 1700,
    timeMinutes: 20,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI02",
    name: "Große Körperpflege (Ganzwäsche)",
    description: "Große Körperpflege mit Ganzkörperwäsche am Bett oder Waschbecken",
    sgbType: "XI",
    basePriceCents: 3000,
    timeMinutes: 35,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI03",
    name: "Vollbad / Dusche",
    description: "Vollbad in der Badewanne oder Dusche mit vollständiger Grundpflege",
    sgbType: "XI",
    basePriceCents: 3800,
    timeMinutes: 40,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI04",
    name: "Lagerung / Positionswechsel",
    description: "Spezielle Lagerung und Positionswechsel zur Dekubitusprophylaxe",
    sgbType: "XI",
    basePriceCents: 900,
    timeMinutes: 10,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI05",
    name: "Mobilisation",
    description: "Unterstützung bei Mobilisation und Transfers (Bett-Rollstuhl, Steh-/Gehübungen)",
    sgbType: "XI",
    basePriceCents: 1300,
    timeMinutes: 15,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI06",
    name: "Hilfe bei Ausscheidungen",
    description: "Hilfe bei der Ausscheidung inkl. Intimpflege und Inkontinenzversorgung",
    sgbType: "XI",
    basePriceCents: 1100,
    timeMinutes: 12,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI07",
    name: "Hilfe bei der Nahrungsaufnahme",
    description: "Unterstützung und Beaufsichtigung bei der Nahrungsaufnahme",
    sgbType: "XI",
    basePriceCents: 1500,
    timeMinutes: 18,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI08",
    name: "Sondenkost (PEG / NGS)",
    description: "Verabreichung von Sondenkost über PEG- oder nasogastrale Sonde",
    sgbType: "XI",
    basePriceCents: 1000,
    timeMinutes: 10,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI09",
    name: "Injektionen / Verbandswechsel",
    description: "Behandlungspflege: subkutane Injektion, einfacher Verbandswechsel (SGB V)",
    sgbType: "V",
    basePriceCents: 1600,
    timeMinutes: 15,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI10",
    name: "Wundversorgung komplex",
    description: "Komplexe Wundversorgung, Stomaversorgung, Katheterisierung (SGB V)",
    sgbType: "V",
    basePriceCents: 2800,
    timeMinutes: 25,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI11",
    name: "Hauswirtschaft Grundleistung",
    description: "Grundlegende hauswirtschaftliche Leistungen (Reinigung, Ordnung, Müll)",
    sgbType: "XI",
    basePriceCents: 2200,
    timeMinutes: 25,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI12",
    name: "Hauswirtschaft erweitert",
    description: "Erweiterte hauswirtschaftliche Versorgung inkl. Einkauf, Wäsche, Mahlzeiten",
    sgbType: "XI",
    basePriceCents: 3600,
    timeMinutes: 45,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI13",
    name: "Betreuungsleistung 30 Min.",
    description: "Betreuungsleistung und soziale Teilhabe, 30 Minuten",
    sgbType: "XI",
    basePriceCents: 1800,
    timeMinutes: 30,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI14",
    name: "Betreuungsleistung 60 Min.",
    description: "Betreuungsleistung und soziale Teilhabe, 60 Minuten",
    sgbType: "XI",
    basePriceCents: 3200,
    timeMinutes: 60,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI15",
    name: "Hausbesuchspauschale",
    description: "Pauschale für jeden Hausbesuch (Wegepauschale)",
    sgbType: "XI",
    basePriceCents: 600,
    timeMinutes: 0,
    pricingModel: "fixed",
  },
  {
    bundesland: "NI",
    lkNumber: "NI16",
    name: "Beratungsbesuch §37 Abs. 3 SGB XI",
    description: "Pflegeberatungsbesuch gemäß §37 Abs. 3 SGB XI für Pflegegeldempfänger",
    sgbType: "XI",
    basePriceCents: 8500,
    timeMinutes: 30,
    pricingModel: "fixed",
  },
];

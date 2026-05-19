/**
 * Berlin Leistungskomplexe (SGB XI / SGB V) — BE01–BE17
 *
 * Berlin hat zusätzlich BE15 Demenz-Betreuungszuschlag als zeitbasierte Leistung (€0,38/min).
 * Demenzpflege läuft trotzdem primär über §45b Entlastungsbetrag (€125/Monat) —
 * BE15 ist ein Ergänzungszuschlag bei dokumentiertem erhöhtem Betreuungsbedarf.
 *
 * Grundlage: Vergütungsvereinbarung gemäß §89 SGB XI Berlin, Anlage Leistungskomplexe.
 * Behandlungspflegeleistungen (BE09, BE10) werden über SGB V §37 Abs.2 abgerechnet.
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

export const berlinLeistungskomplexe: LeistungskomplexSeed[] = [
  {
    bundesland: "BE",
    lkNumber: "BE01",
    name: "Kleine Grundpflege (Teilwäsche)",
    description: "Kleine Grundpflege mit Teilkörperwäsche (Gesicht, Hände, Intimbereich)",
    sgbType: "XI",
    basePriceCents: 1800,
    timeMinutes: 20,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE02",
    name: "Große Grundpflege (Ganzwäsche)",
    description: "Große Grundpflege mit Ganzkörperwäsche am Bett oder Waschbecken",
    sgbType: "XI",
    basePriceCents: 3200,
    timeMinutes: 35,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE03",
    name: "Vollbad / Duschen",
    description: "Vollbad in der Badewanne oder Dusche mit vollständiger Grundpflege",
    sgbType: "XI",
    basePriceCents: 4000,
    timeMinutes: 45,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE04",
    name: "Lagerung / Positionswechsel",
    description: "Spezielle Lagerung und Positionswechsel zur Dekubitusprophylaxe",
    sgbType: "XI",
    basePriceCents: 900,
    timeMinutes: 10,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE05",
    name: "Mobilisation",
    description: "Unterstützung bei Mobilisation, Transfers (Bett-Rollstuhl, Steh-/Gehübungen)",
    sgbType: "XI",
    basePriceCents: 1300,
    timeMinutes: 15,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE06",
    name: "Hilfe bei Ausscheidungen",
    description: "Hilfe bei der Ausscheidung inkl. Intimpflege und Inkontinenzversorgung",
    sgbType: "XI",
    basePriceCents: 1100,
    timeMinutes: 12,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE07",
    name: "Hilfe bei der Nahrungsaufnahme",
    description: "Unterstützung und Beaufsichtigung bei der Nahrungsaufnahme",
    sgbType: "XI",
    basePriceCents: 1500,
    timeMinutes: 15,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE08",
    name: "Sondenkost (PEG/NGS)",
    description: "Verabreichung von Sondenkost über PEG- oder nasogastrale Sonde",
    sgbType: "XI",
    basePriceCents: 1000,
    timeMinutes: 10,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE09",
    name: "Behandlungspflege einfach (Injektion/Verbandswechsel)",
    description: "Einfache Behandlungspflege: subkutane Injektion, einfacher Verbandswechsel",
    sgbType: "V",
    basePriceCents: 1500,
    timeMinutes: 15,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE10",
    name: "Behandlungspflege komplex (Wunde/Stoma)",
    description: "Komplexe Behandlungspflege: Wundversorgung, Stomaversorgung, Katheterisierung",
    sgbType: "V",
    basePriceCents: 2800,
    timeMinutes: 25,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE11",
    name: "Hauswirtschaft Grundleistung",
    description: "Grundlegende hauswirtschaftliche Leistungen (Reinigung, Ordnung, Müll)",
    sgbType: "XI",
    basePriceCents: 2200,
    timeMinutes: 25,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE12",
    name: "Hauswirtschaft erweitert",
    description: "Erweiterte hauswirtschaftliche Versorgung inkl. Einkauf, Wäsche, Mahlzeiten",
    sgbType: "XI",
    basePriceCents: 3500,
    timeMinutes: 45,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE13",
    name: "Betreuungsleistung 30 Min.",
    description: "Betreuungsleistung und soziale Teilhabe, 30 Minuten",
    sgbType: "XI",
    basePriceCents: 1800,
    timeMinutes: 30,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE14",
    name: "Betreuungsleistung 60 Min.",
    description: "Betreuungsleistung und soziale Teilhabe, 60 Minuten",
    sgbType: "XI",
    basePriceCents: 3200,
    timeMinutes: 60,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE15",
    name: "Demenz-Betreuungszuschlag (zeitbasiert)",
    description:
      "Ergänzungszuschlag bei dokumentiertem erhöhtem Betreuungsbedarf (Demenz), €0,38/min; Abrechnung zusätzlich zu BE13/BE14",
    sgbType: "XI",
    basePriceCents: 38,
    timeMinutes: 0,
    pricingModel: "per_minute",
  },
  {
    bundesland: "BE",
    lkNumber: "BE16",
    name: "Hausbesuchspauschale",
    description: "Pauschale für jeden Hausbesuch (Wegepauschale)",
    sgbType: "XI",
    basePriceCents: 600,
    timeMinutes: 0,
    pricingModel: "fixed",
  },
  {
    bundesland: "BE",
    lkNumber: "BE17",
    name: "Beratungsbesuch §37 Abs. 3 SGB XI",
    description: "Pflegeberatungsbesuch gemäß §37 Abs. 3 SGB XI für Pflegegeldempfänger",
    sgbType: "XI",
    basePriceCents: 8500,
    timeMinutes: 30,
    pricingModel: "fixed",
  },
];

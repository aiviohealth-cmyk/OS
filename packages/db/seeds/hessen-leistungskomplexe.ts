/**
 * Hessen Leistungskomplexe (SGB XI) Seed Data
 * Based on HE Vergütungsvereinbarungen gemäß § 89 SGB XI
 * Prices are in cents (EUR)
 * Time allocations are in minutes
 *
 * Source: Aktuelle Leistungskomplexe für Hessen (exemplarisch, stand 2026)
 */

export const hessenLeistungskomplexe = [
  // Grundpflege — Körperpflege
  {
    bundesland: "HE",
    lkNumber: "HE01",
    name: "Kleine Morgen-/Abendtoilette",
    sgbType: "XI" as const,
    basePriceCents: 1890, // 18,90 EUR
    timeMinutes: 20,
  },
  {
    bundesland: "HE",
    lkNumber: "HE02",
    name: "Große Morgen-/Abendtoilette",
    sgbType: "XI" as const,
    basePriceCents: 3120, // 31,20 EUR
    timeMinutes: 35,
  },
  {
    bundesland: "HE",
    lkNumber: "HE03",
    name: "Teilwäsche",
    sgbType: "XI" as const,
    basePriceCents: 1340, // 13,40 EUR
    timeMinutes: 15,
  },
  {
    bundesland: "HE",
    lkNumber: "HE04",
    name: "Ganzkörperpflege / Duschen",
    sgbType: "XI" as const,
    basePriceCents: 3780, // 37,80 EUR
    timeMinutes: 40,
  },
  {
    bundesland: "HE",
    lkNumber: "HE05",
    name: "Baden / Vollbad",
    sgbType: "XI" as const,
    basePriceCents: 4250, // 42,50 EUR
    timeMinutes: 45,
  },

  // Grundpflege — Ernährung
  {
    bundesland: "HE",
    lkNumber: "HE06",
    name: "Hilfe bei der Nahrungsaufnahme (enterale Ernährung)",
    sgbType: "XI" as const,
    basePriceCents: 1560, // 15,60 EUR
    timeMinutes: 15,
  },
  {
    bundesland: "HE",
    lkNumber: "HE07",
    name: "Zubereitung einer Mahlzeit (Vollversorgung)",
    sgbType: "XI" as const,
    basePriceCents: 1890, // 18,90 EUR
    timeMinutes: 20,
  },

  // Grundpflege — Mobilität
  {
    bundesland: "HE",
    lkNumber: "HE08",
    name: "Transfer / Positionswechsel im Bett",
    sgbType: "XI" as const,
    basePriceCents: 980, // 9,80 EUR
    timeMinutes: 10,
  },
  {
    bundesland: "HE",
    lkNumber: "HE09",
    name: "Hilfe beim An- und Auskleiden",
    sgbType: "XI" as const,
    basePriceCents: 1120, // 11,20 EUR
    timeMinutes: 12,
  },
  {
    bundesland: "HE",
    lkNumber: "HE10",
    name: "Begleitung / Unterstützung bei der Mobilität",
    sgbType: "XI" as const,
    basePriceCents: 1450, // 14,50 EUR
    timeMinutes: 20,
  },

  // Behandlungspflege
  {
    bundesland: "HE",
    lkNumber: "HE11",
    name: "Medikamentengabe (oral / subcutan / inhalativ)",
    sgbType: "V" as const,
    basePriceCents: 1230, // 12,30 EUR
    timeMinutes: 10,
  },
  {
    bundesland: "HE",
    lkNumber: "HE12",
    name: "Injektionen (subcutan / intramuskulär)",
    sgbType: "V" as const,
    basePriceCents: 1560, // 15,60 EUR
    timeMinutes: 10,
  },
  {
    bundesland: "HE",
    lkNumber: "HE13",
    name: "Verbandswechsel / Wundversorgung einfach",
    sgbType: "V" as const,
    basePriceCents: 2340, // 23,40 EUR
    timeMinutes: 20,
  },
  {
    bundesland: "HE",
    lkNumber: "HE14",
    name: "Verbandswechsel / Wundversorgung komplex",
    sgbType: "V" as const,
    basePriceCents: 3560, // 35,60 EUR
    timeMinutes: 30,
  },
  {
    bundesland: "HE",
    lkNumber: "HE15",
    name: "Katheterisierung / Einmalkatheter",
    sgbType: "V" as const,
    basePriceCents: 2890, // 28,90 EUR
    timeMinutes: 20,
  },
  {
    bundesland: "HE",
    lkNumber: "HE16",
    name: "Dauerkatheter-Pflege / Wechsel",
    sgbType: "V" as const,
    basePriceCents: 3450, // 34,50 EUR
    timeMinutes: 25,
  },
  {
    bundesland: "HE",
    lkNumber: "HE17",
    name: "Stomapflege / Wechsel",
    sgbType: "V" as const,
    basePriceCents: 3120, // 31,20 EUR
    timeMinutes: 25,
  },
  {
    bundesland: "HE",
    lkNumber: "HE18",
    name: "Kompressionstherapie",
    sgbType: "V" as const,
    basePriceCents: 2450, // 24,50 EUR
    timeMinutes: 20,
  },
  {
    bundesland: "HE",
    lkNumber: "HE19",
    name: "Messung + Dokumentation Vitalzeichen",
    sgbType: "V" as const,
    basePriceCents: 980, // 9,80 EUR
    timeMinutes: 10,
  },

  // Hauswirtschaft
  {
    bundesland: "HE",
    lkNumber: "HE20",
    name: "Hauswirtschaftliche Grundversorgung",
    sgbType: "XI" as const,
    basePriceCents: 2230, // 22,30 EUR
    timeMinutes: 30,
  },
  {
    bundesland: "HE",
    lkNumber: "HE21",
    name: "Wäscheversorgung / Kleiderpflege",
    sgbType: "XI" as const,
    basePriceCents: 1450, // 14,50 EUR
    timeMinutes: 20,
  },
  {
    bundesland: "HE",
    lkNumber: "HE22",
    name: "Einkaufen / Besorgungen",
    sgbType: "XI" as const,
    basePriceCents: 1120, // 11,20 EUR
    timeMinutes: 30,
  },

  // Betreuung / Soziale Teilhabe
  {
    bundesland: "HE",
    lkNumber: "HE23",
    name: "Betreuungsleistung (Grundleistung 30 Min.)",
    sgbType: "XI" as const,
    basePriceCents: 1680, // 16,80 EUR
    timeMinutes: 30,
  },
  {
    bundesland: "HE",
    lkNumber: "HE24",
    name: "Betreuungsleistung (Erweiterung 60 Min.)",
    sgbType: "XI" as const,
    basePriceCents: 3120, // 31,20 EUR
    timeMinutes: 60,
  },

  // Zusatzleistungen
  {
    bundesland: "HE",
    lkNumber: "HE25",
    name: "Nachtwache (pro angefangene Stunde)",
    sgbType: "XI" as const,
    basePriceCents: 3450, // 34,50 EUR
    timeMinutes: 60,
  },
  {
    bundesland: "HE",
    lkNumber: "HE26",
    name: "Fahrtkosten — pauschal pro Besuch",
    sgbType: "XI" as const,
    basePriceCents: 420, // 4,20 EUR
    timeMinutes: 0,
  },
  // NOTE: HE27 "Palliativpflege Grundversorgung" removed — not in official Hessen
  // Leistungsbeschreibung §89 SGB XI. Palliativpflege in HE runs via:
  // (a) Standard LKs for AAPV, (b) §37b SGB V / SAPV via KV Hessen separately.
];

export interface LeistungskomplexSeed {
  bundesland: string;
  lkNumber: string;
  name: string;
  sgbType: "XI" | "V";
  basePriceCents: number;
  timeMinutes: number;
}

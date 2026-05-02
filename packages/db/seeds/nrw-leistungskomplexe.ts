/**
 * NRW Leistungskomplexe (SGB XI) Seed Data
 * Based on current NRW Vergütungsvereinbarungen
 * Prices are in cents (EUR)
 * Time allocations are in minutes
 *
 * Source: Aktuelle Leistungskomplexe für NRW (exemplarisch)
 */

export const nrwLeistungskomplexe = [
  // Grundpflege (Körperpflege & Kontinenzförderung)
  {
    bundesland: "NRW",
    lkNumber: "01a",
    name: "Grundpflege - Teilleistung - Körperpflege",
    sgbType: "XI" as const,
    basePriceCents: 2845, // 28,45 EUR
    timeMinutes: 25,
  },
  {
    bundesland: "NRW",
    lkNumber: "01b",
    name: "Grundpflege - Teilleistung - Kontinenzförderung",
    sgbType: "XI" as const,
    basePriceCents: 1490, // 14,90 EUR
    timeMinutes: 10,
  },
  {
    bundesland: "NRW",
    lkNumber: "02",
    name: "Grundpflege - Vollleistung",
    sgbType: "XI" as const,
    basePriceCents: 4840, // 48,40 EUR
    timeMinutes: 45,
  },

  // Behandlungspflege (Medizinisch notwendige Leistungen)
  {
    bundesland: "NRW",
    lkNumber: "03a",
    name: "Behandlungspflege - Injektionen, Blutentnahmen, Verbandswechsel",
    sgbType: "XI" as const,
    basePriceCents: 2345, // 23,45 EUR
    timeMinutes: 15,
  },
  {
    bundesland: "NRW",
    lkNumber: "03b",
    name: "Behandlungspflege - Kompressionstherapie, Wundbehandlung",
    sgbType: "XI" as const,
    basePriceCents: 2890, // 28,90 EUR
    timeMinutes: 20,
  },
  {
    bundesland: "NRW",
    lkNumber: "03c",
    name: "Behandlungspflege - Katheteraustausch, Stomaversorgung",
    sgbType: "XI" as const,
    basePriceCents: 3450, // 34,50 EUR
    timeMinutes: 25,
  },

  // Leistungen der hauswirtschaftlichen Versorgung
  {
    bundesland: "NRW",
    lkNumber: "04a",
    name: "Hauswirtschaftliche Versorgung - Reinigung Wohnung",
    sgbType: "XI" as const,
    basePriceCents: 1995, // 19,95 EUR
    timeMinutes: 25,
  },
  {
    bundesland: "NRW",
    lkNumber: "04b",
    name: "Hauswirtschaftliche Versorgung - Wäscheversorgung",
    sgbType: "XI" as const,
    basePriceCents: 1345, // 13,45 EUR
    timeMinutes: 15,
  },
  {
    bundesland: "NRW",
    lkNumber: "04c",
    name: "Hauswirtschaftliche Versorgung - Versorgung mit Lebensmitteln",
    sgbType: "XI" as const,
    basePriceCents: 1595, // 15,95 EUR
    timeMinutes: 20,
  },
  {
    bundesland: "NRW",
    lkNumber: "04d",
    name: "Hauswirtschaftliche Versorgung - Zubereitung von Mahlzeiten",
    sgbType: "XI" as const,
    basePriceCents: 1795, // 17,95 EUR
    timeMinutes: 20,
  },

  // Betreuungsleistungen
  {
    bundesland: "NRW",
    lkNumber: "05a",
    name: "Betreuung - Beaufsichtigung & Anleitung (grundsätzlich)",
    sgbType: "XI" as const,
    basePriceCents: 1445, // 14,45 EUR
    timeMinutes: 15,
  },
  {
    bundesland: "NRW",
    lkNumber: "05b",
    name: "Betreuung - Aktivierung, Beschäftigung (psychisch erkrankt)",
    sgbType: "XI" as const,
    basePriceCents: 1645, // 16,45 EUR
    timeMinutes: 20,
  },
  {
    bundesland: "NRW",
    lkNumber: "05c",
    name: "Betreuung - Unterstützung bei Orientierungsproblemen",
    sgbType: "XI" as const,
    basePriceCents: 1545, // 15,45 EUR
    timeMinutes: 15,
  },

  // Spezialisierte Leistungen
  {
    bundesland: "NRW",
    lkNumber: "06a",
    name: "Spezialisierte Leistung - Wundmanagement nach Einstiegsphase",
    sgbType: "XI" as const,
    basePriceCents: 4950, // 49,50 EUR
    timeMinutes: 35,
  },
  {
    bundesland: "NRW",
    lkNumber: "06b",
    name: "Spezialisierte Leistung - Stomamanagement",
    sgbType: "XI" as const,
    basePriceCents: 3890, // 38,90 EUR
    timeMinutes: 25,
  },
  {
    bundesland: "NRW",
    lkNumber: "06c",
    name: "Spezialisierte Leistung - Kathetermanagement",
    sgbType: "XI" as const,
    basePriceCents: 3650, // 36,50 EUR
    timeMinutes: 25,
  },
  {
    bundesland: "NRW",
    lkNumber: "06d",
    name: "Spezialisierte Leistung - Parenterale Ernährung",
    sgbType: "XI" as const,
    basePriceCents: 5240, // 52,40 EUR
    timeMinutes: 40,
  },
  {
    bundesland: "NRW",
    lkNumber: "06e",
    name: "Spezialisierte Leistung - Beatmungsmanagement",
    sgbType: "XI" as const,
    basePriceCents: 7890, // 78,90 EUR
    timeMinutes: 60,
  },

  // Palliativpflege
  {
    bundesland: "NRW",
    lkNumber: "07a",
    name: "Palliativpflege - Schmerzmanagement",
    sgbType: "XI" as const,
    basePriceCents: 6240, // 62,40 EUR
    timeMinutes: 45,
  },
  {
    bundesland: "NRW",
    lkNumber: "07b",
    name: "Palliativpflege - Symptommanagement",
    sgbType: "XI" as const,
    basePriceCents: 5890, // 58,90 EUR
    timeMinutes: 40,
  },
  {
    bundesland: "NRW",
    lkNumber: "07c",
    name: "Palliativpflege - Psychosoziale Unterstützung",
    sgbType: "XI" as const,
    basePriceCents: 3450, // 34,50 EUR
    timeMinutes: 30,
  },

  // Zusatzleistungen
  {
    bundesland: "NRW",
    lkNumber: "08a",
    name: "Zusatzleistung - Nachtwache (pro Stunde)",
    sgbType: "XI" as const,
    basePriceCents: 2895, // 28,95 EUR
    timeMinutes: 60,
  },
  {
    bundesland: "NRW",
    lkNumber: "08b",
    name: "Zusatzleistung - Bereitschaftsdienst",
    sgbType: "XI" as const,
    basePriceCents: 1545, // 15,45 EUR
    timeMinutes: 60,
  },

  // Fahrtkosten
  {
    bundesland: "NRW",
    lkNumber: "09",
    name: "Fahrtkosten - pauschal pro Besuch",
    sgbType: "XI" as const,
    basePriceCents: 380, // 3,80 EUR
    timeMinutes: 0,
  },
];

export interface LeistungskomplexSeed {
  bundesland: string;
  lkNumber: string;
  name: string;
  sgbType: "XI" | "V";
  basePriceCents: number;
  timeMinutes: number;
}

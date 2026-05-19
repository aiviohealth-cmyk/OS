/**
 * NRW Leistungskomplexe (SGB XI) — Offizieller Katalog LK 1–33
 *
 * Grundlage: Anlage A der Vergütungsvereinbarung gemäß §89 SGB XI NRW
 * Punktwert ab 01.01.2026: €0,00519 pro Punkt (§26 Abs. 3 PflBG-Refinanzierungszuschlag)
 * Punktwert ab 01.01.2025: €0,00449 pro Punkt (Vorjahr)
 *
 * Preise für 2025 (validFrom 2025-01-01).
 * LK 31–33 sind zeitbasiert (pricingModel: 'per_minute', basePriceCents = Minutenpreis).
 *
 * Quellen:
 * - LfK NRW: https://www.lfk-online.de/pflegedienste/downloads/dokumente/vertraege_mit_pflegekassen/ambulante_pflege.html
 * - adagio-pflege.de (Preisübersicht 2025)
 * - VDEK NRW: https://www.vdek.com/LVen/NRW/Service/Pflegeversicherung/Ambulante_Pflege.html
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

export const nrwLeistungskomplexe: LeistungskomplexSeed[] = [
  // ─── Einzelleistungen Körperpflege ──────────────────────────────────────
  {
    bundesland: "NRW",
    lkNumber: "1",
    name: "Ganzwaschung",
    description: "Vollständige Körperpflege inkl. Waschen, Abtrocknen, Eincremen",
    sgbType: "XI",
    basePriceCents: 2780,
    timeMinutes: 45,
  },
  {
    bundesland: "NRW",
    lkNumber: "2",
    name: "Teilwaschung",
    description: "Teilkörperpflege (Gesicht, Hände, Intimbereich oder Oberkörper)",
    sgbType: "XI",
    basePriceCents: 1488,
    timeMinutes: 20,
  },
  {
    bundesland: "NRW",
    lkNumber: "3",
    name: "Ausscheidungen",
    description: "Hilfe bei der Ausscheidung inkl. Inkontinenzversorgung",
    sgbType: "XI",
    basePriceCents: 679,
    timeMinutes: 10,
  },
  {
    bundesland: "NRW",
    lkNumber: "4",
    name: "Selbstständige Nahrungsaufnahme",
    description: "Vorbereitung und Unterstützung zur selbstständigen Nahrungsaufnahme",
    sgbType: "XI",
    basePriceCents: 679,
    timeMinutes: 10,
  },
  {
    bundesland: "NRW",
    lkNumber: "5",
    name: "Hilfe bei der Nahrungsaufnahme",
    description: "Assistenz oder vollständige Übernahme der Nahrungsaufnahme",
    sgbType: "XI",
    basePriceCents: 1697,
    timeMinutes: 20,
  },
  {
    bundesland: "NRW",
    lkNumber: "6",
    name: "Sondenernährung",
    description: "Versorgung über PEG-Sonde oder nasogastrale Sonde",
    sgbType: "XI",
    basePriceCents: 679,
    timeMinutes: 10,
  },
  {
    bundesland: "NRW",
    lkNumber: "7",
    name: "Lagern / Betten",
    description: "Positionswechsel, Lagerung zur Dekubitusprophylaxe",
    sgbType: "XI",
    basePriceCents: 679,
    timeMinutes: 10,
  },
  {
    bundesland: "NRW",
    lkNumber: "8",
    name: "Mobilisation",
    description: "Unterstützung beim Aufstehen, Hinsetzen, Gehen, Transfer",
    sgbType: "XI",
    basePriceCents: 1220,
    timeMinutes: 15,
  },

  // ─── Hauswirtschaft & Alltagsbewältigung ──────────────────────────────
  {
    bundesland: "NRW",
    lkNumber: "9",
    name: "Arztbesuche / Behördengänge",
    description: "Begleitung zu Arzt, Behörden oder notwendigen Außenterminen",
    sgbType: "XI",
    basePriceCents: 2349,
    timeMinutes: 40,
  },
  {
    bundesland: "NRW",
    lkNumber: "10",
    name: "Beheizen der Wohnung",
    description: "Heizung regulieren, Heizmaterial bereitstellen",
    sgbType: "XI",
    basePriceCents: 392,
    timeMinutes: 10,
  },
  {
    bundesland: "NRW",
    lkNumber: "11",
    name: "Einkaufen",
    description: "Lebensmittel und Bedarfsgüter besorgen",
    sgbType: "XI",
    basePriceCents: 979,
    timeMinutes: 30,
  },
  {
    bundesland: "NRW",
    lkNumber: "12",
    name: "Zubereiten von warmen Speisen",
    description: "Mahlzeitenzubereitung (warm)",
    sgbType: "XI",
    basePriceCents: 979,
    timeMinutes: 25,
  },
  {
    bundesland: "NRW",
    lkNumber: "13",
    name: "Aufräumen / Reinigen der Wohnung",
    description: "Ordnen, Staubsaugen, Wischen der Wohnräume",
    sgbType: "XI",
    basePriceCents: 3524,
    timeMinutes: 60,
  },
  {
    bundesland: "NRW",
    lkNumber: "14",
    name: "Waschen und Pflegen der Wäsche",
    description: "Wäsche waschen, trocknen, bügeln, einräumen",
    sgbType: "XI",
    basePriceCents: 2349,
    timeMinutes: 45,
  },

  // ─── Hausbesuch & Beratung ────────────────────────────────────────────
  {
    bundesland: "NRW",
    lkNumber: "15",
    name: "Hausbesuchspauschale",
    description: "Anfahrtspauschale pro Hausbesuch (Standard)",
    sgbType: "XI",
    basePriceCents: 559,
    timeMinutes: 0,
  },
  {
    bundesland: "NRW",
    lkNumber: "15a",
    name: "Erhöhte Hausbesuchspauschale",
    description: "Erhöhte Anfahrtspauschale (z.B. Nacht, Wochenende, weite Entfernung)",
    sgbType: "XI",
    basePriceCents: 697,
    timeMinutes: 0,
  },
  {
    bundesland: "NRW",
    lkNumber: "16",
    name: "Erstgespräch",
    description: "Erstbesuch inkl. Anamnese, Pflegeplanung, Leistungsauswahl und Vertragsabschluss",
    sgbType: "XI",
    basePriceCents: 10440,
    timeMinutes: 90,
  },
  {
    bundesland: "NRW",
    lkNumber: "16a",
    name: "Folgebesuch bei wesentlichen Änderungen",
    description:
      "Erneute Pflegeplanung bei relevanten Veränderungen des Gesundheitszustands oder Pflegegrads",
    sgbType: "XI",
    basePriceCents: 5873,
    timeMinutes: 60,
  },
  {
    bundesland: "NRW",
    lkNumber: "17",
    name: "Beratungsbesuch §37 Abs. 3 SGB XI",
    description: "Pflegeberatungsbesuch bei Inanspruchnahme von Pflegegeld (Pflicht ab PG 2)",
    sgbType: "XI",
    basePriceCents: 8809,
    timeMinutes: 30,
  },

  // ─── Kombinierte Grundpflege-Komplexe ────────────────────────────────
  {
    bundesland: "NRW",
    lkNumber: "18",
    name: "Große Grundpflege mit Lagern/Betten und Ernährung",
    description: "Ganzwaschung + Lagerung + Hilfe Nahrungsaufnahme",
    sgbType: "XI",
    basePriceCents: 4130,
    timeMinutes: 50,
  },
  {
    bundesland: "NRW",
    lkNumber: "19",
    name: "Große Grundpflege",
    description: "Ganzwaschung ohne Lagerung und Ernährungsunterstützung",
    sgbType: "XI",
    basePriceCents: 3047,
    timeMinutes: 40,
  },
  {
    bundesland: "NRW",
    lkNumber: "20",
    name: "Kleine Grundpflege mit Lagern/Betten und Ernährung",
    description: "Teilwaschung + Lagerung + Hilfe Nahrungsaufnahme",
    sgbType: "XI",
    basePriceCents: 3047,
    timeMinutes: 40,
  },
  {
    bundesland: "NRW",
    lkNumber: "21",
    name: "Kleine Grundpflege",
    description: "Teilwaschung ohne Lagerung und Ernährungsunterstützung",
    sgbType: "XI",
    basePriceCents: 1964,
    timeMinutes: 25,
  },
  {
    bundesland: "NRW",
    lkNumber: "22",
    name: "Große hauswirtschaftliche Versorgung",
    description: "Umfassende Hauswirtschaft (Reinigung, Wäsche, Mahlzeit, Einkauf kombiniert)",
    sgbType: "XI",
    basePriceCents: 4959,
    timeMinutes: 75,
  },
  {
    bundesland: "NRW",
    lkNumber: "23",
    name: "Große Grundpflege mit Lagern/Betten",
    description: "Ganzwaschung + Lagerung (ohne Ernährungsleistung)",
    sgbType: "XI",
    basePriceCents: 3524,
    timeMinutes: 45,
  },
  {
    bundesland: "NRW",
    lkNumber: "24",
    name: "Große Grundpflege mit Lagern/Betten und assistierter Ernährung",
    description: "Ganzwaschung + Lagerung + vollständige Übernahme Nahrungsaufnahme",
    sgbType: "XI",
    basePriceCents: 5011,
    timeMinutes: 55,
  },
  {
    bundesland: "NRW",
    lkNumber: "25",
    name: "Kleine Grundpflege mit Lagern/Betten",
    description: "Teilwaschung + Lagerung (ohne Ernährungsleistung)",
    sgbType: "XI",
    basePriceCents: 2369,
    timeMinutes: 30,
  },
  {
    bundesland: "NRW",
    lkNumber: "26",
    name: "Kleine Grundpflege mit Lagern/Betten und assistierter Ernährung",
    description: "Teilwaschung + Lagerung + vollständige Übernahme Nahrungsaufnahme",
    sgbType: "XI",
    basePriceCents: 3928,
    timeMinutes: 40,
  },

  // ─── Kleine pflegerische Hilfestellungen ─────────────────────────────
  {
    bundesland: "NRW",
    lkNumber: "27",
    name: "Kleine pflegerische Hilfestellung 1",
    description: "Kurzintervention: Hilfe bei Ausscheidung oder einfacher Körperpflege",
    sgbType: "XI",
    basePriceCents: 679,
    timeMinutes: 10,
  },
  {
    bundesland: "NRW",
    lkNumber: "28",
    name: "Kleine pflegerische Hilfestellung 2",
    description: "Kurzintervention: Lagern oder Mobilisation",
    sgbType: "XI",
    basePriceCents: 679,
    timeMinutes: 10,
  },
  {
    bundesland: "NRW",
    lkNumber: "29",
    name: "Kleine pflegerische Hilfestellung 3",
    description: "Kurzintervention: Nahrungsaufnahme oder Sondenkost",
    sgbType: "XI",
    basePriceCents: 1148,
    timeMinutes: 15,
  },
  {
    bundesland: "NRW",
    lkNumber: "30",
    name: "Kleine pflegerische Hilfestellung 4",
    description: "Kurzintervention: einfache Hilfestellung ohne Körperpflege",
    sgbType: "XI",
    basePriceCents: 522,
    timeMinutes: 8,
  },

  // ─── Zeitbasierte Leistungen (per_minute) ────────────────────────────
  // LK 31–33: basePriceCents = Preis pro Minute (68 ct/min = €0,68/min)
  {
    bundesland: "NRW",
    lkNumber: "31",
    name: "Pflegerische Betreuung",
    description:
      "Beaufsichtigung, Aktivierung, kognitive Anregung — auch für Demenzpatienten. Abrechnung pro Minute.",
    sgbType: "XI",
    basePriceCents: 68,
    timeMinutes: 0,
    pricingModel: "per_minute",
  },
  {
    bundesland: "NRW",
    lkNumber: "32",
    name: "Hilfe bei Haushaltsführung",
    description: "Anleitung und Unterstützung bei der Haushaltsführung. Abrechnung pro Minute.",
    sgbType: "XI",
    basePriceCents: 68,
    timeMinutes: 0,
    pricingModel: "per_minute",
  },
  {
    bundesland: "NRW",
    lkNumber: "33",
    name: "Hauswirtschaftliche Versorgung",
    description: "Allgemeine hauswirtschaftliche Versorgung (zeitbasiert). Abrechnung pro Minute.",
    sgbType: "XI",
    basePriceCents: 68,
    timeMinutes: 0,
    pricingModel: "per_minute",
  },
];

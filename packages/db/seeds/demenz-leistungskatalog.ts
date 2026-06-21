/**
 * Demenzpflege-Leistungskatalog (§45b SGB XI) — Bundesweit
 *
 * Rechtsgrundlage: §45b SGB XI (Betreuungsleistungen nach §45b SGB XI für Menschen mit Demenz)
 * 
 * Diese Leistungen sind bundesweit gültig und ergänzen die regulären SGB XI-Leistungskomplexe.
 * Sie richten sich speziell an Menschen mit erheblichem Betreuungsbedarf (Demenz, kognitive Einschränkungen).
 *
 * Abrechnung: billing_track = 'sgb_xi_demenz'
 * bundesland = 'BUNDESWEIT'
 *
 * Quellen:
 * - §45b SGB XI: https://www.sozialgesetzbuch-sgb.de/sgbxi/45b.html
 * - GKV-Spitzenverband Betreuung: https://www.gkv-spitzenverband.de/pflegeversicherung/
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

export const demenzLeistungskatalog: LeistungskomplexSeed[] = [
  // ─── Kognitive Aktivierung & Gedächtnistraining ───────────────────────
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "DEM-01",
    name: "Kognitive Aktivierung / Gedächtnistraining",
    description:
      "Gezielte Übungen zur Förderung kognitiver Funktionen: Gedächtnis, Konzentration, " +
      "Orientierung. Gruppen- oder Einzelsetting. §45b SGB XI.",
    sgbType: "XI",
    basePriceCents: 4500, // ~€45 pro Einheit (à 60 Min)
    timeMinutes: 60,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "DEM-02",
    name: "Realitätsorientierungstraining (ROT)",
    description:
      "Unterstützung bei der zeitlichen, örtlichen und situativen Orientierung. " +
      "Arbeit mit Kalender, Uhr, aktuellen Ereignissen. §45b SGB XI.",
    sgbType: "XI",
    basePriceCents: 3800, // ~€38 pro Einheit
    timeMinutes: 45,
  },

  // ─── Kommunikationsbegleitung ─────────────────────────────────────────
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "DEM-03",
    name: "Kommunikationsbegleitung (sprachbeeinträchtigte Demenzpatienten)",
    description:
      "Unterstützung bei sprachlichen Verständigungsschwierigkeiten, " +
      "aktives Zuhören, Validierung nach Kitwood. §45b SGB XI.",
    sgbType: "XI",
    basePriceCents: 4200, // ~€42 pro Einheit
    timeMinutes: 45,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "DEM-04",
    name: "Biografiearbeit / Lebenserinnerung",
    description:
      "Gespräche zur Lebensgeschichte, Erinnerungsalben, biografische Materialien. " +
      "Fördert Identität und Selbstwertgefühl. §45b SGB XI.",
    sgbType: "XI",
    basePriceCents: 4000, // ~€40 pro Einheit
    timeMinutes: 45,
  },

  // ─── Alltagsbegleitung & Strukturierung ───────────────────────────────
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "DEM-05",
    name: "Alltagsbegleitung intensiv (Vollbild-Demenz)",
    description:
      "Kontinuierliche Begleitung im fortgeschrittenen Demenzstadium. " +
      "Strukturierung des Tagesablaufs, Begleitung bei Verrichtungen. §45b SGB XI.",
    sgbType: "XI",
    basePriceCents: 5200, // ~€52 pro Einheit (intensiver Bedarf)
    timeMinutes: 60,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "DEM-06",
    name: "Strukturierungshilfe / Tagesplanung",
    description:
      "Unterstützung bei der Planung und Strukturierung des Tagesablaufs. " +
      "Rhythmusgebung, feste Zeiten für Aktivitäten. §45b SGB XI.",
    sgbType: "XI",
    basePriceCents: 3500, // ~€35 pro Einheit
    timeMinutes: 30,
  },

  // ─── Sicherheitsbegleitung & Wanderprävention ─────────────────────────
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "DEM-07",
    name: "Wanderprävention / Sicherheitsbegleitung",
    description:
      "Begleitung bei Weglauftendenz, Orientierungslosigkeit. " +
      "Sicherstellung der Patientensicherheit. §45b SGB XI.",
    sgbType: "XI",
    basePriceCents: 4800, // ~€48 pro Einheit
    timeMinutes: 60,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "DEM-08",
    name: "Nachtwache (Unruhezustände bei Demenz)",
    description:
      "Spezifische nächtliche Betreuung bei Demenz-bedingter nächtlicher Unruhe, " +
      "Sundowning-Syndrom. §45b SGB XI.",
    sgbType: "XI",
    basePriceCents: 6500, // ~€65 pro Nachteinheit
    timeMinutes: 60,
  },

  // ─── Angehörigenbegleitung ────────────────────────────────────────────
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "DEM-09",
    name: "Angehörigenbegleitung / -beratung Demenz",
    description:
      "Beratung und Anleitung pflegender Angehöriger im Umgang mit Demenzkranken. " +
      "Psychoedukation, Entstigmatisierung. §45b SGB XI.",
    sgbType: "XI",
    basePriceCents: 5500, // ~€55 pro Beratungseinheit
    timeMinutes: 45,
  },

  // ─── Soziale Integration & Aktivierung ────────────────────────────────
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "DEM-10",
    name: "Soziale Integration / Teilhabebegleitung",
    description:
      "Begleitung zu sozialen Aktivitäten, Besuchen, Veranstaltungen. " +
      "Förderung sozialer Kontakte. §45b SGB XI.",
    sgbType: "XI",
    basePriceCents: 4200, // ~€42 pro Einheit
    timeMinutes: 60,
  },
  {
    bundesland: "BUNDESWEIT",
    lkNumber: "DEM-11",
    name: "Sinnesaktivierung (Snoezelen, Basale Stimulation)",
    description:
      "Multisensorische Aktivierung: Musik, Gerüche, taktile Reize. " +
      "Besonders für fortgeschrittene Demenzstadien. §45b SGB XI.",
    sgbType: "XI",
    basePriceCents: 3800, // ~€38 pro Einheit
    timeMinutes: 45,
  },
];

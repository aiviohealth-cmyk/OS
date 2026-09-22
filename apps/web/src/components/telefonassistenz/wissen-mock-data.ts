import type { OpenQuestion, KnowledgeEntry } from "./wissen-types";

export const MOCK_OPEN_QUESTIONS: OpenQuestion[] = [
  {
    id: "oq1",
    frage: "Wann ist der nächste Termin bei Frau Meyer?",
    haeufigkeit: 4,
    zuletztGestellt: "2026-09-21",
    status: "offen",
  },
  {
    id: "oq2",
    frage: "Welche Leistungen werden bei Hausbesuch abgerechnet?",
    haeufigkeit: 3,
    zuletztGestellt: "2026-09-20",
    status: "offen",
  },
  {
    id: "oq3",
    frage: "Wer ist für Herr Schäfer zuständig?",
    haeufigkeit: 2,
    zuletztGestellt: "2026-09-19",
    status: "offen",
  },
];

export const MOCK_KNOWLEDGE_ENTRIES: KnowledgeEntry[] = [
  {
    id: "ke1",
    titel: "Hausbesuch – Ablauf und Dokumentation",
    kategorie: "Verordnung",
    gueltigBis: "2026-12-31",
    status: "aktiv",
    wissenseintrag:
      "Ein Hausbesuch beginnt mit der Vitalzeichenkontrolle, gefolgt von der pflegerischen Versorgung. Die Dokumentation erfolgt direkt in der Orai-App. Bei Auffälligkeiten bitte die PDL informieren.",
    quelle: "PDL Schulung 2026",
    createdAt: "2026-09-01",
    genutzt: 268,
    zuletztGenutzt: "2026-09-22T09:12:00",
    geaendertVon: "Anna Schmidt",
    geaendertAm: "2026-09-02",
  },
  {
    id: "ke2",
    titel: "Telefonische Erreichbarkeit außerhalb der Dienstzeiten",
    kategorie: "Allgemein",
    gueltigBis: null,
    status: "aktiv",
    wissenseintrag:
      "Außerhalb der Dienstzeiten (Mo–Fr 8–18 Uhr) ist der Bereitschaftsdienst unter +49 221 987 65 00 erreichbar.",
    createdAt: "2026-08-15",
    genutzt: 142,
    zuletztGenutzt: "2026-09-21T15:30:00",
    geaendertVon: "Markus Weber",
    geaendertAm: "2026-08-16",
  },
  {
    id: "ke3",
    titel: "Abrechnung von Fahrkosten",
    kategorie: "Abrechnung",
    gueltigBis: "2026-10-01",
    status: "aktiv",
    wissenseintrag:
      "Fahrkosten können mit 0,30 € pro Kilometer abgerechnet werden. Voraussetzung ist die Nutzung des eigenen PKWs.",
    quelle: "AOK-Richtlinie 2026",
    createdAt: "2026-07-01",
    genutzt: 89,
    zuletztGenutzt: "2026-09-18T11:05:00",
    geaendertVon: "Anna Schmidt",
    geaendertAm: "2026-07-15",
  },
  {
    id: "ke4",
    titel: "Krankmeldung – Meldefristen",
    kategorie: "Krankmeldung",
    gueltigBis: "2026-09-15",
    status: "abgelaufen",
    wissenseintrag:
      "Krankmeldung bitte bis spätestens 7:30 Uhr am ersten Krankheitstag an die PDL.",
    createdAt: "2026-06-01",
    genutzt: 12,
    zuletztGenutzt: "2026-09-10T08:45:00",
    geaendertVon: "Markus Weber",
    geaendertAm: "2026-06-15",
  },
  {
    id: "ke5",
    titel: "Datenschutz – Umgang mit Patientendaten",
    kategorie: "Allgemein",
    gueltigBis: null,
    status: "deaktiviert",
    wissenseintrag: "Patientendaten dürfen nur auf verschlüsselten Geräten gespeichert werden.",
    createdAt: "2026-05-01",
    genutzt: 0,
    geaendertVon: "Admin",
    geaendertAm: "2026-05-01",
  },
];

import { db } from "../../src/client";
import { leistungskomplexe } from "../src/schema/leistungskomplexe.js";

const _SONNENSCHEIN_TENANT_ID = "sonnenschein-demo-001";

// NRW Leistungskomplexe (SGB XI) - Representative set (15 Komplexe)
const nrwLeistungskomplexe = [
  // Grundpflege (Basic Care)
  {
    bundesland: "NRW",
    lkNumber: "01a",
    name: "Grundpflege - Teilleistung - Körperpflege",
    description: "Unterstützung bei der Körperpflege (Waschen, Duschen, Rasieren)",
    sgbType: "XI" as const,
    basePriceCents: 2845,
    timeMinutes: 25,
    validFrom: "2024-01-01" as const,
  },
  {
    bundesland: "NRW",
    lkNumber: "01b",
    name: "Grundpflege - Teilleistung - Kontinenzförderung",
    description: "Hilfe bei der Toilettengänge und Kontinenzförderung",
    sgbType: "XI" as const,
    basePriceCents: 1490,
    timeMinutes: 10,
    validFrom: "2024-01-01" as const,
  },
  {
    bundesland: "NRW",
    lkNumber: "02",
    name: "Grundpflege - Vollleistung",
    description: "Komplette Grundpflege einschließlich Körperpflege und Kontinenz",
    sgbType: "XI" as const,
    basePriceCents: 4840,
    timeMinutes: 45,
    validFrom: "2024-01-01" as const,
  },
  // Behandlungspflege (Treatment Care)
  {
    bundesland: "NRW",
    lkNumber: "03a",
    name: "Behandlungspflege - Injektionen, Blutentnahmen, Verbandswechsel",
    description: "Medizinische Behandlungen wie Injektionen und Wundversorgung",
    sgbType: "XI" as const,
    basePriceCents: 2345,
    timeMinutes: 15,
    validFrom: "2024-01-01" as const,
  },
  {
    bundesland: "NRW",
    lkNumber: "03b",
    name: "Behandlungspflege - Kompressionstherapie, Wundbehandlung",
    description: "Spezialisierte Wundbehandlung und Kompressionsbehandlung",
    sgbType: "XI" as const,
    basePriceCents: 2890,
    timeMinutes: 20,
    validFrom: "2024-01-01" as const,
  },
  {
    bundesland: "NRW",
    lkNumber: "03c",
    name: "Behandlungspflege - Katheteraustausch, Stomaversorgung",
    description: "Kathetermanagement und Stomaversorgung",
    sgbType: "XI" as const,
    basePriceCents: 3450,
    timeMinutes: 25,
    validFrom: "2024-01-01" as const,
  },
  // Hauswirtschaftliche Versorgung
  {
    bundesland: "NRW",
    lkNumber: "04a",
    name: "Hauswirtschaftliche Versorgung - Reinigung Wohnung",
    description: "Reinigung der Wohnung inkl. Staubsaugen und Wischen",
    sgbType: "XI" as const,
    basePriceCents: 1995,
    timeMinutes: 25,
    validFrom: "2024-01-01" as const,
  },
  {
    bundesland: "NRW",
    lkNumber: "04b",
    name: "Hauswirtschaftliche Versorgung - Wäscheversorgung",
    description: "Waschen, Bügeln und Versorgen mit Wäsche",
    sgbType: "XI" as const,
    basePriceCents: 1345,
    timeMinutes: 15,
    validFrom: "2024-01-01" as const,
  },
  {
    bundesland: "NRW",
    lkNumber: "04c",
    name: "Hauswirtschaftliche Versorgung - Versorgung mit Lebensmitteln",
    description: "Einkaufen und Bereitstellen von Lebensmitteln",
    sgbType: "XI" as const,
    basePriceCents: 1595,
    timeMinutes: 20,
    validFrom: "2024-01-01" as const,
  },
  {
    bundesland: "NRW",
    lkNumber: "04d",
    name: "Hauswirtschaftliche Versorgung - Zubereitung von Mahlzeiten",
    description: "Zubereitung und Anrichten von Mahlzeiten",
    sgbType: "XI" as const,
    basePriceCents: 1795,
    timeMinutes: 20,
    validFrom: "2024-01-01" as const,
  },
  // Betreuungsleistungen
  {
    bundesland: "NRW",
    lkNumber: "05a",
    name: "Betreuung - Beaufsichtigung & Anleitung (grundsätzlich)",
    description: "Allgemeine Beaufsichtigung und Anleitung im Alltag",
    sgbType: "XI" as const,
    basePriceCents: 1445,
    timeMinutes: 15,
    validFrom: "2024-01-01" as const,
  },
  {
    bundesland: "NRW",
    lkNumber: "05b",
    name: "Betreuung - Aktivierung, Beschäftigung (psychisch erkrankt)",
    description: "Aktivierung und Beschäftigung für psychisch erkrankte Personen",
    sgbType: "XI" as const,
    basePriceCents: 1645,
    timeMinutes: 20,
    validFrom: "2024-01-01" as const,
  },
  {
    bundesland: "NRW",
    lkNumber: "05c",
    name: "Betreuung - Unterstützung bei Orientierungsproblemen",
    description: "Hilfe bei zeitlicher und örtlicher Orientierung",
    sgbType: "XI" as const,
    basePriceCents: 1545,
    timeMinutes: 15,
    validFrom: "2024-01-01" as const,
  },
  // Spezialisierte Leistungen
  {
    bundesland: "NRW",
    lkNumber: "06a",
    name: "Spezialisierte Leistung - Wundmanagement nach Einstiegsphase",
    description: "Spezialisiertes Wundmanagement nach initialer Behandlung",
    sgbType: "XI" as const,
    basePriceCents: 4950,
    timeMinutes: 35,
    validFrom: "2024-01-01" as const,
  },
  {
    bundesland: "NRW",
    lkNumber: "06b",
    name: "Spezialisierte Leistung - Stomamanagement",
    description: "Spezialisierte Versorgung und Betreuung von Stoma",
    sgbType: "XI" as const,
    basePriceCents: 3890,
    timeMinutes: 25,
    validFrom: "2024-01-01" as const,
  },
];

async function seedLeistungskatalogeNRW() {
  console.log("🌱 Seeding NRW Leistungskataloge for Pflegedienst Sonnenschein...");

  for (const lk of nrwLeistungskomplexe) {
    await db
      .insert(leistungskomplexe)
      .values(lk)
      .onConflictDoUpdate({
        target: [
          leistungskomplexe.bundesland,
          leistungskomplexe.lkNumber,
          leistungskomplexe.validFrom,
        ],
        set: {
          name: lk.name,
          description: lk.description,
          sgbType: lk.sgbType,
          basePriceCents: lk.basePriceCents,
          timeMinutes: lk.timeMinutes,
          updatedAt: new Date(),
        },
      });
  }

  console.log(`✅ ${nrwLeistungskomplexe.length} NRW Leistungskataloge seeded successfully!`);
}

export { seedLeistungskatalogeNRW, nrwLeistungskomplexe };

// Auto-run when imported
seedLeistungskatalogeNRW().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});

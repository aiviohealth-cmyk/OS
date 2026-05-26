import { db } from "../client.js";
import { icd10Codes } from "../schema/icd10_codes.js";

const seedData = [
  {
    code: "E11.9",
    description: "Diabetes mellitus Typ 2 ohne Komplikationen",
    descriptionEn: "Type 2 diabetes mellitus without complications",
    chapter: "IV",
  },
  {
    code: "I10",
    description: "Essentielle (primäre) Hypertonie",
    descriptionEn: "Essential (primary) hypertension",
    chapter: "IX",
  },
  {
    code: "F03",
    description: "Demenz, nicht näher bezeichnet",
    descriptionEn: "Unspecified dementia",
    chapter: "V",
  },
  {
    code: "M79.3",
    description: "Pannikulitis, nicht näher bezeichnet",
    descriptionEn: "Panniculitis, unspecified",
    chapter: "XIII",
  },
  {
    code: "J44.1",
    description: "Chronische obstruktive Lungenkrankheit mit akuter Exazerbation",
    descriptionEn: "Chronic obstructive pulmonary disease with acute exacerbation",
    chapter: "X",
  },
  {
    code: "G47.3",
    description: "Schlafapnoe",
    descriptionEn: "Sleep apnea",
    chapter: "VI",
  },
  {
    code: "I25.1",
    description: "Atherosklerotische Herzkrankheit",
    descriptionEn: "Atherosclerotic heart disease",
    chapter: "IX",
  },
  {
    code: "F32.9",
    description: "Depressive Episode, nicht näher bezeichnet",
    descriptionEn: "Depressive episode, unspecified",
    chapter: "V",
  },
  {
    code: "M54.5",
    description: "Kreuzschmerz",
    descriptionEn: "Low back pain",
    chapter: "XIII",
  },
  {
    code: "J45.9",
    description: "Asthma bronchiale, nicht näher bezeichnet",
    descriptionEn: "Asthma, unspecified",
    chapter: "X",
  },
  {
    code: "E10.9",
    description: "Diabetes mellitus Typ 1 ohne Komplikationen",
    descriptionEn: "Type 1 diabetes mellitus without complications",
    chapter: "IV",
  },
  {
    code: "I48.9",
    description: "Vorhofflimmern und Vorhofflattern, nicht näher bezeichnet",
    descriptionEn: "Atrial fibrillation and atrial flutter, unspecified",
    chapter: "IX",
  },
  {
    code: "M81.9",
    description: "Osteoporose, nicht näher bezeichnet",
    descriptionEn: "Osteoporosis, unspecified",
    chapter: "XIII",
  },
  {
    code: "F41.9",
    description: "Angststörung, nicht näher bezeichnet",
    descriptionEn: "Anxiety disorder, unspecified",
    chapter: "V",
  },
  {
    code: "K21.0",
    description: "Gastroösophageale Refluxkrankheit mit Ösophagitis",
    descriptionEn: "Gastro-esophageal reflux disease with esophagitis",
    chapter: "XI",
  },
];

export async function seedICD10Codes() {
  console.log("Seeding ICD-10 codes...");
  try {
    await db.insert(icd10Codes).values(seedData).onConflictDoNothing();
    console.log(`✅ Seeded ${seedData.length} ICD-10 codes`);
  } catch (error) {
    console.error("❌ Error seeding ICD-10 codes:", error);
    throw error;
  }
}

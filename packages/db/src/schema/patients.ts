import {
  pgTable,
  text,
  timestamp,
  varchar,
  date,
  pgEnum,
  integer,
  jsonb,
  boolean,
  numeric,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { kostentraeger } from "./kostentraeger.js";

export const pflegeGradEnum = pgEnum("pflege_grad", [
  "pg0", // Beantragt
  "pg1", // Pflegegrad 1
  "pg2",
  "pg3",
  "pg4",
  "pg5",
]);

export const patientStatusEnum = pgEnum("patient_status", ["active", "inactive", "deceased"]);

export const vertreterTypEnum = pgEnum("vertreter_typ", [
  "betreuer",
  "vorsorgevollmacht",
  "elternteil",
  "keine",
]);

export const kostentraegerTypEnum = pgEnum("kostentraeger_typ", [
  "gkv",
  "pkv",
  "beihilfe",
  "selbstzahler",
]);

export const kassengruppeEnum = pgEnum("kassengruppe", [
  "aok",
  "bkk",
  "ersatzkasse",
  "ikk",
  "sonstige",
]);

// MDK QPR Ambulant — Pflegesituation enums (GRAAAAAA-1040)
export const mobilitaetEnum = pgEnum("mobilitaet", [
  "selbststaendig",
  "eingeschraenkt",
  "abhaengig",
  "bettlaegerig",
]);

export const hygienebedarfEnum = pgEnum("hygienebedarf", [
  "keine_besonderheiten",
  "kontaktisolation",
  "troepfchenisolation",
  "vollschutz",
]);

export const ernaehrungsformEnum = pgEnum("ernaehrungsform", [
  "normal",
  "sonde",
  "partiell",
  "parenteral",
]);

export const kommunikationEnum = pgEnum("kommunikation", [
  "uneingeschraenkt",
  "eingeschraenkt",
  "nonverbal",
]);

export const kognitiverStatusEnum = pgEnum("kognitiver_status", [
  "orientiert",
  "leicht_eingeschraenkt",
  "mittel_eingeschraenkt",
  "schwer_eingeschraenkt",
]);

export const sturzrisikoEnum = pgEnum("sturzrisiko", ["niedrig", "mittel", "hoch"]);

export const dekubitusrisikoEnum = pgEnum("dekubitusrisiko", ["kein", "niedrig", "mittel", "hoch"]);

// Patienten (Pflegebedürftige)
export const patients = pgTable("patients", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  dateOfBirth: date("date_of_birth").notNull(),
  gender: varchar("gender", { length: 10 }), // 'male', 'female', 'other'
  // Pflegegarde & Versicherung
  pflegeGrad: pflegeGradEnum("pflege_grad").notNull(),
  pflegeGradSince: date("pflege_grad_since"),
  kostentraegerId: text("kostentraeger_id")
    .notNull()
    .references(() => kostentraeger.id, { onDelete: "restrict" }),
  versichertenNummer: varchar("versicherten_nummer", { length: 30 }),
  // Adresse
  street: varchar("street", { length: 255 }).notNull(),
  houseNumber: varchar("house_number", { length: 20 }).notNull(),
  postalCode: varchar("postal_code", { length: 10 }).notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  // Kontakt
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 255 }),
  // Emergency Contact
  emergencyContact: jsonb("emergency_contact").$type<{
    name?: string;
    phone?: string;
    relationship?: string;
  }>(),
  // Status & Soft Delete
  status: patientStatusEnum("status").notNull().default("active"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  // DSGVO: Consent & Audit
  consentGivenAt: timestamp("consent_given_at", { withTimezone: true }),
  consentDocumentUrl: text("consent_document_url"),
  // Pflegerische Informationen
  notes: text("notes"),
  // Geo-Koordinaten für Tourenplanung
  lat: integer("lat_microdeg"), // Breite * 1e6
  lng: integer("lng_microdeg"), // Länge * 1e6
  // Hausarzt-Block (SGB V §37)
  hausarztName: varchar("hausarzt_name", { length: 255 }),
  hausarztAdresse: varchar("hausarzt_adresse", { length: 255 }),
  hausarztTelefon: varchar("hausarzt_telefon", { length: 30 }),
  hausarztFax: varchar("hausarzt_fax", { length: 30 }),
  lanr: varchar("lanr", { length: 9 }),
  // Rechtliche Vertretung
  rechtlicherVertreterName: varchar("rechtlicher_vertreter_name", { length: 255 }),
  rechtlicherVertreterTelefon: varchar("rechtlicher_vertreter_telefon", { length: 30 }),
  vertreterTyp: vertreterTypEnum("vertreter_typ"),
  bevollmaechtigterName: varchar("bevollmaechtigter_name", { length: 255 }),
  bevollmaechtigterTelefon: varchar("bevollmaechtigter_telefon", { length: 30 }),
  betreuungsbeschlussReferenz: varchar("betreuungsbeschluss_referenz", { length: 100 }),
  // Abrechnung / Versicherung
  kostentraegerTyp: kostentraegerTypEnum("kostentraeger_typ"),
  kassengruppe: kassengruppeEnum("kassengruppe"),
  zuzahlungsbefreiung: boolean("zuzahlungsbefreiung").notNull().default(false),
  zuzahlungsbefreiungBis: date("zuzahlungsbefreiung_bis"),
  genehmigungsNummer: varchar("genehmigungsnummer", { length: 50 }),
  genehmigteStundenProWoche: numeric("genehmigte_stunden_pro_woche", { precision: 5, scale: 2 }),
  // Identität / DSGVO (DTA §302)
  versichertenGruppenSchluessel: varchar("versicherten_gruppen_schluessel", { length: 20 }),
  bewertungsinstanz: varchar("bewertungsinstanz", { length: 100 }),
  // MDK QPR Ambulant — Diagnosen & Medizin (GRAAAAAA-1040)
  icdCodes:
    jsonb("icd_codes").$type<
      { code: string; bezeichnung: string; datum?: string; typ: "haupt" | "neben" }[]
    >(),
  allergien:
    jsonb("allergien").$type<
      { allergen: string; schweregrad: "mild" | "moderat" | "schwer"; reaktion: string }[]
    >(),
  kontraindikationen: text("kontraindikationen"),
  medikamente:
    jsonb("medikamente").$type<
      { name: string; wirkstoff?: string; dosis: string; einnahme: string }[]
    >(),
  // MDK QPR Ambulant — Pflegesituation / Versorgungslage
  mobilitaet: mobilitaetEnum("mobilitaet"),
  hilfsmittel: jsonb("hilfsmittel").$type<{ bezeichnung: string; hilfsmittelnummer?: string }[]>(),
  hygienebedarf: hygienebedarfEnum("hygienebedarf"),
  ernaehrungsform: ernaehrungsformEnum("ernaehrungsform"),
  schluckstoerung: boolean("schluckstoerung"),
  kommunikation: kommunikationEnum("kommunikation"),
  kognitiverStatus: kognitiverStatusEnum("kognitiver_status"),
  sturzrisiko: sturzrisikoEnum("sturzrisiko"),
  dekubitusrisiko: dekubitusrisikoEnum("dekubitusrisiko"),
  // MDK QPR Ambulant — Erweiterte Rechtliche Vertretung
  vorsorgevollmachtDatum: date("vorsorgevollmacht_datum"),
  patientenverfuegungVorhanden: boolean("patientenverfuegung_vorhanden"),
  patientenverfuegungDatum: date("patientenverfuegung_datum"),
  betreuungsgerichtBez: varchar("betreuungsgericht_bez", { length: 255 }),
  betreuungsgerichtAz: varchar("betreuungsgericht_az", { length: 100 }),
  naechsterAngehoerigeName: varchar("naechster_angehoerige_name", { length: 255 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Patient = typeof patients.$inferSelect;
export type NewPatient = typeof patients.$inferInsert;

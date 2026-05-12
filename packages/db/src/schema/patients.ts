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
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { kostentraeger } from "./kostentraeger.js";
import { subTenants } from "./sub_tenants.js";

export const pflegeGradEnum = pgEnum("pflege_grad", [
  "pg0", // Beantragt
  "pg1", // Pflegegrad 1
  "pg2",
  "pg3",
  "pg4",
  "pg5",
]);

export const patientStatusEnum = pgEnum("patient_status", ["active", "inactive", "deceased"]);

// Patienten (Pflegebedürftige)
export const patients = pgTable("patients", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  subTenantId: text("sub_tenant_id").references(() => subTenants.id, { onDelete: "cascade" }),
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
  // Behandlungspflege-Budget (SGB V, manuell eingebbar)
  behandlungspflegeBudgetCents: integer("behandlungspflege_budget_cents"),
  // Versorgungszeitraum
  versorgungsbeginn: date("versorgungsbeginn"),
  versorgungsende: date("versorgungsende"),
  // Betreuer/Vorsorgevollmacht (BGB §1896)
  betreuerName: text("betreuer_name"),
  betreuerTelefon: text("betreuer_telefon"),
  betreuerArt: text("betreuer_art"), // gesetzlich | vorsorgevollmacht | betreuungsverfuegung
  betreuerUmfang: text("betreuer_umfang"),
  betreuerRegisternummer: text("betreuer_registernummer"),
  patientenverfuegungVorhanden: boolean("patientenverfuegung_vorhanden").notNull().default(false),
  // DSGVO-Einwilligung (DSGVO Art. 9)
  dsgvoEinwilligungDatum: timestamp("dsgvo_einwilligung_datum", { withTimezone: true }),
  dsgvoWiderrufDatum: timestamp("dsgvo_widerruf_datum", { withTimezone: true }),
  // UX-Qualität (P2)
  schluesselNummer: text("schluessel_nummer"), // Schlüsselnummer/Keysafe-Code
  sprachPraefenz: text("sprach_praeferenz"), // z.B. "de", "tr", "ru", "ar"
  besuchsHinweise: text("besuchs_hinweise"), // Freitext: Parken, Haustier, Klingel etc.
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Patient = typeof patients.$inferSelect;
export type NewPatient = typeof patients.$inferInsert;

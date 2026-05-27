import { boolean, pgEnum, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";

export const contactRelationshipEnum = pgEnum("contact_relationship", [
  "family", // Familienangehöriger
  "friend", // Freund
  "legal_guardian", // Vormund
  "doctor", // Behandelnder Arzt
  "tandem_care", // Tandem-Care (Beziehungsgestaltung/Demenz)
  "other", // Sonstige
]);

export const patientContacts = pgTable("patient_contacts", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  relationship: contactRelationshipEnum("relationship").notNull(),
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 255 }),
  isPrimary: boolean("is_primary").notNull().default(false),
  notes: text("notes"),
  // DSGVO: Consent
  consentGivenAt: timestamp("consent_given_at", { withTimezone: true }),
  // Audit
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PatientContact = typeof patientContacts.$inferSelect;
export type NewPatientContact = typeof patientContacts.$inferInsert;

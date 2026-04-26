import {
  pgTable,
  text,
  timestamp,
  varchar,
  date,
  pgEnum,
  integer,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const pflegeGradEnum = pgEnum("pflege_grad", [
  "pg1",
  "pg2",
  "pg3",
  "pg4",
  "pg5",
]);

// Patienten (Pflegebedürftige)
export const patients = pgTable("patients", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  dateOfBirth: date("date_of_birth").notNull(),
  pflegeGrad: pflegeGradEnum("pflege_grad").notNull(),
  // Adresse
  street: varchar("street", { length: 255 }).notNull(),
  houseNumber: varchar("house_number", { length: 20 }).notNull(),
  postalCode: varchar("postal_code", { length: 10 }).notNull(),
  city: varchar("city", { length: 100 }).notNull(),
  // Versicherung
  krankenkasse: varchar("krankenkasse", { length: 255 }),
  versichertenNummer: varchar("versicherten_nummer", { length: 30 }),
  // Pflegerische Informationen
  notes: text("notes"),
  // Geo-Koordinaten für Tourenplanung
  lat: integer("lat_microdeg"), // Breite * 1e6
  lng: integer("lng_microdeg"), // Länge * 1e6
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Patient = typeof patients.$inferSelect;
export type NewPatient = typeof patients.$inferInsert;

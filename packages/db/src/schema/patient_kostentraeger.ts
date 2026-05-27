import { boolean, date, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";
import { sgbTypeEnum } from "./contracts.js";
import { kostentraeger } from "./kostentraeger.js";
import { patients } from "./patients.js";

export const patientKostentraeger = pgTable(
  "patient_kostentraeger",
  {
    patientId: text("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    kostentraegerId: text("kostentraeger_id")
      .notNull()
      .references(() => kostentraeger.id, { onDelete: "cascade" }),
    sgbType: sgbTypeEnum("sgb_type").notNull(),
    isPrimary: boolean("is_primary").notNull().default(false),
    validFrom: date("valid_from").notNull(),
    validTo: date("valid_to"),
    versichertenNummer: text("versicherten_nummer"),
    genehmigungsnummer: text("genehmigungsnummer"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({
      name: "patient_kostentraeger_pk",
      columns: [table.patientId, table.kostentraegerId, table.validFrom],
    }),
  ]
);

export type PatientKostentraeger = typeof patientKostentraeger.$inferSelect;
export type NewPatientKostentraeger = typeof patientKostentraeger.$inferInsert;

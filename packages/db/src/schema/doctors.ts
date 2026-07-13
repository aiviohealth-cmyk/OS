import { boolean, date, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";
import { doctorsDirectory } from "./doctorsDirectory.js";
import { patients } from "./patients.js";
import { tenants } from "./tenants.js";

export const doctors = pgTable("doctors", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  lanr: text("lanr"),
  nachname: text("nachname").notNull(),
  vorname: text("vorname"),
  titel: text("titel"),
  fachgebiet: text("fachgebiet"),
  praxisName: text("praxis_name"),
  strasse: text("strasse"),
  plz: text("plz"),
  ort: text("ort"),
  telefon: text("telefon"),
  fax: text("fax"),
  bsnr: text("bsnr"),
  centralDirectoryId: text("central_directory_id").references(() => doctorsDirectory.id, {
    onDelete: "set null",
  }),
  copiedAt: timestamp("copied_at", { withTimezone: true }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const patientDoctors = pgTable(
  "patient_doctors",
  {
    patientId: text("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    doctorId: text("doctor_id")
      .notNull()
      .references(() => doctors.id, { onDelete: "cascade" }),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    isHausarzt: boolean("is_hausarzt").notNull().default(false),
    gueltigVon: date("gueltig_von"),
    gueltigBis: date("gueltig_bis"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [unique("patient_doctors_unique").on(table.patientId, table.doctorId)]
);

import {
  pgTable,
  text,
  timestamp,
  integer,
  numeric,
  varchar,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { staff } from "./staff.js";

export const vitalSigns = pgTable(
  "vital_signs",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "cascade" }),
    recordedBy: text("recorded_by")
      .notNull()
      .references(() => staff.id, { onDelete: "restrict" }),
    recordedAt: timestamp("recorded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    systolicBp: integer("systolic_bp"),
    diastolicBp: integer("diastolic_bp"),
    pulse: integer("pulse"),
    temperature: numeric("temperature", { precision: 4, scale: 1 }),
    bloodGlucose: numeric("blood_glucose", { precision: 5, scale: 1 }),
    o2Saturation: integer("o2_saturation"),
    weight: numeric("weight", { precision: 5, scale: 2 }),
    painNrs: integer("pain_nrs"),
    notes: text("notes"),
    clientId: varchar("client_id", { length: 36 }).unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    painNrsCheck: check(
      "pain_nrs_check",
      sql`${table.painNrs} >= 0 AND ${table.painNrs} <= 10`,
    ),
  }),
);

export type VitalSign = typeof vitalSigns.$inferSelect;
export type NewVitalSign = typeof vitalSigns.$inferInsert;

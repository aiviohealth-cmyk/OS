import { date, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { patientCarePeriods } from "./patient_care_periods.js";
import { patients } from "./patients.js";
import { tenants } from "./tenants.js";

export const interruptionTypeEnum = pgEnum("interruption_type", [
  "KRANKENHAUS",
  "REHABILITATION",
  "KURZZEITPFLEGE",
  "URLAUB_KLIENT",
  "SONSTIGES",
]);

export const careInterruptions = pgTable("care_interruptions", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  carePeriodId: text("care_period_id").references(() => patientCarePeriods.id, {
    onDelete: "set null",
  }),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  type: interruptionTypeEnum("type").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CareInterruption = typeof careInterruptions.$inferSelect;
export type NewCareInterruption = typeof careInterruptions.$inferInsert;
export type InterruptionType = (typeof interruptionTypeEnum.enumValues)[number];

import {
  pgEnum,
  pgTable,
  text,
  timestamp,
  date,
  integer,
  json,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { leistungsplaene } from "./leistungsplaene.js";
import { visits } from "./visits.js";

export const planEinsatzStatusEnum = pgEnum("plan_einsatz_status", [
  "geplant",
  "uebernommen",
  "abgesagt",
]);

export const planEinsaetze = pgTable("plan_einsaetze", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  planId: text("plan_id")
    .notNull()
    .references(() => leistungsplaene.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  plannedDate: date("planned_date").notNull(),
  lkNummern: json("lk_nummern").$type<string[]>().notNull().default([]),
  dauerMin: integer("dauer_min").notNull().default(30),
  status: planEinsatzStatusEnum("status").notNull().default("geplant"),
  visitId: text("visit_id").references(() => visits.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type PlanEinsatz = typeof planEinsaetze.$inferSelect;
export type NewPlanEinsatz = typeof planEinsaetze.$inferInsert;

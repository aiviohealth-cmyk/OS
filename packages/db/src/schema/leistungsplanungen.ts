import { date, integer, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { carePlans } from "./care_plans.js";
import { patients } from "./patients.js";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const leistungsplanungStatusEnum = pgEnum("leistungsplanung_status", [
  "entwurf",
  "freigegeben",
  "in_abrechnung",
]);

export const leistungsplanungen = pgTable("leistungsplanungen", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  createdByUserId: text("created_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  freigegebenByUserId: text("freigegeben_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  // Self-reference for versioning (new draft created from a released plan)
  parentPlanungId: text("parent_planung_id").references((): AnyPgColumn => leistungsplanungen.id, {
    onDelete: "set null",
  }),
  version: integer("version").notNull().default(1),
  status: leistungsplanungStatusEnum("status").notNull().default("entwurf"),
  validFrom: date("valid_from").notNull(),
  validTo: date("valid_to"),
  notes: text("notes"),
  freigegebenAt: timestamp("freigegeben_at", { withTimezone: true }),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  carePlanId: text("care_plan_id").references(() => carePlans.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Leistungsplanung = typeof leistungsplanungen.$inferSelect;
export type NewLeistungsplanung = typeof leistungsplanungen.$inferInsert;

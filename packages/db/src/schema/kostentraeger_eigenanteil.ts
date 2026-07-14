import { integer, numeric, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { kostentraeger } from "./kostentraeger.js";
import { patients } from "./patients.js";
import { tenants } from "./tenants.js";

export const kostentraegerEigenanteil = pgTable("kostentraeger_eigenanteil", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  kostentraegerId: text("kostentraeger_id")
    .notNull()
    .references(() => kostentraeger.id, { onDelete: "restrict" }),
  splitType: text("split_type").notNull().default("percentage"),
  splitValue: numeric("split_value", { precision: 10, scale: 2 }).notNull().default("0"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type KostentraegerEigenanteil = typeof kostentraegerEigenanteil.$inferSelect;
export type NewKostentraegerEigenanteil = typeof kostentraegerEigenanteil.$inferInsert;

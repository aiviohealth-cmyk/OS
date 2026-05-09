import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  varchar,
  date,
  integer,
  unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { users } from "./users.js";

export const leistungsartEnum = pgEnum("leistungsart", [
  "privatleistung",
  "sgb_xi_grundpflege",
  "sgb_xi_behandlungspflege",
  "sgb_xi_hauswirtschaft",
]);

export const unitTypeEnum = pgEnum("unit_type", [
  "stunde",
  "einsatz",
  "monat",
  "einheit",
]);

export const estimateStatusEnum = pgEnum("estimate_status", [
  "draft",
  "sent",
  "accepted",
  "rejected",
  "expired",
]);

export const estimates = pgTable(
  "estimates",
  {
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
    estimateNumber: varchar("estimate_number", { length: 50 }).notNull(),
    leistungsart: leistungsartEnum("leistungsart").notNull(),
    validFrom: date("valid_from").notNull(),
    validTo: date("valid_to").notNull(),
    status: estimateStatusEnum("status").notNull().default("draft"),
    totalCents: integer("total_cents").notNull().default(0),
    notes: text("notes"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueEstimateNumber: unique().on(table.tenantId, table.estimateNumber),
  }),
);

export type Estimate = typeof estimates.$inferSelect;
export type NewEstimate = typeof estimates.$inferInsert;

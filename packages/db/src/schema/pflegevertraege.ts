import {
  pgTable,
  pgEnum,
  text,
  timestamp,
  varchar,
  date,
  unique,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { estimates } from "./estimates.js";
import { leistungsartEnum } from "./estimates.js";

export const pflegevertragStatusEnum = pgEnum("pflegevertrag_status", [
  "draft",
  "active",
  "suspended",
  "terminated",
]);

export const pflegevertraege = pgTable(
  "pflegevertraege",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    patientId: text("patient_id")
      .notNull()
      .references(() => patients.id, { onDelete: "restrict" }),
    estimateId: text("estimate_id").references(() => estimates.id, {
      onDelete: "restrict",
    }),
    contractNumber: varchar("contract_number", { length: 50 }).notNull(),
    leistungsart: leistungsartEnum("leistungsart").notNull(),
    status: pflegevertragStatusEnum("status").notNull().default("draft"),
    validFrom: date("valid_from").notNull(),
    validTo: date("valid_to"),
    careGoals: text("care_goals"),
    specialRequirements: text("special_requirements"),
    paymentTerms: text("payment_terms"),
    signedByPatientAt: timestamp("signed_by_patient_at", {
      withTimezone: true,
    }),
    signedByStaffAt: timestamp("signed_by_staff_at", { withTimezone: true }),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    uniqueContractNumber: unique().on(table.tenantId, table.contractNumber),
  }),
);

export type Pflegevertrag = typeof pflegevertraege.$inferSelect;
export type NewPflegevertrag = typeof pflegevertraege.$inferInsert;

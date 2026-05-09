<<<<<<< HEAD
import { pgTable, uuid, varchar, timestamp } from 'drizzle-orm/pg-core';

export const billingClaims = pgTable('billing_claims', {
  id: uuid('id').primaryKey().defaultRandom(),
  tenantId: uuid('tenant_id').notNull(),
  subTenantId: uuid('sub_tenant_id').references(() => subTenants.id),
  claimNumber: varchar('claim_number', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().$onUpdate(() => new Date()),
});
=======
import { pgTable, text, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { billingPeriods } from "./billing_periods.js";
import { dta_files } from "./dta_files.js";

export const billingClaimStatusEnum = pgEnum("billing_claim_status", [
  "draft",
  "validated",
  "submitted",
  "accepted",
  "rejected",
  "corrected",
]);

export const billingClaims = pgTable("billing_claims", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  billingPeriodId: text("billing_period_id")
    .notNull()
    .references(() => billingPeriods.id, { onDelete: "restrict" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  kostentraegerIk: text("kostentraeger_ik").notNull(), // IK-Nummer
  kostentraegerName: text("kostentraeger_name").notNull(),
  totalCents: integer("total_cents").notNull(),
  status: billingClaimStatusEnum("status").notNull().default("draft"),
  dtaFileId: text("dta_file_id").references(() => dta_files.id, { onDelete: "set null" }),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  responseAt: timestamp("response_at", { withTimezone: true }),
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type BillingClaim = typeof billingClaims.$inferSelect;
export type NewBillingClaim = typeof billingClaims.$inferInsert;
>>>>>>> develop

import { pgTable, pgEnum, text, timestamp, date } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { pflegevertraege } from "./pflegevertraege.js";

export const leistungsnachweisStatusEnum = pgEnum("leistungsnachweis_status", [
  "pending",
  "signed",
  "billed",
]);

export const leistungsnachweise = pgTable("leistungsnachweise", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  pflegevertragId: text("pflegevertrag_id")
    .notNull()
    .references(() => pflegevertraege.id, { onDelete: "restrict" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  // No FK — visits table lives in the tours module (avoid hard cross-module dep)
  visitId: text("visit_id"),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  serviceDate: date("service_date").notNull(),
  status: leistungsnachweisStatusEnum("status").notNull().default("pending"),
  // Set when status → 'billed'; references billing.service_records.id
  billingServiceRecordId: text("billing_service_record_id"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Leistungsnachweis = typeof leistungsnachweise.$inferSelect;
export type NewLeistungsnachweis = typeof leistungsnachweise.$inferInsert;

import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const patientMandantTransfers = pgTable("patient_mandant_transfers", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id),
  fromMandantId: text("from_mandant_id")
    .notNull()
    .references(() => tenants.id),
  toMandantId: text("to_mandant_id")
    .notNull()
    .references(() => tenants.id),
  reason: text("reason"),
  transferredBy: text("transferred_by")
    .notNull()
    .references(() => users.id),
  transferredAt: timestamp("transferred_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PatientMandantTransfer = typeof patientMandantTransfers.$inferSelect;
export type NewPatientMandantTransfer = typeof patientMandantTransfers.$inferInsert;

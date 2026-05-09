import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";
import { billingClaims } from "./billing_claims.js";
import { serviceRecords } from "./service_records.js";
import { leistungskomplexe } from "./leistungskomplexe.js";

export const billingPositions = pgTable("billing_positions", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  claimId: text("claim_id")
    .notNull()
    .references(() => billingClaims.id, { onDelete: "cascade" }),
  serviceRecordId: text("service_record_id")
    .notNull()
    .references(() => serviceRecords.id, { onDelete: "restrict" }),
  lkId: text("lk_id")
    .notNull()
    .references(() => leistungskomplexe.id, { onDelete: "restrict" }),
  quantity: integer("quantity").notNull(),
  unitCents: integer("unit_cents").notNull(),
  totalCents: integer("total_cents").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type BillingPosition = typeof billingPositions.$inferSelect;
export type NewBillingPosition = typeof billingPositions.$inferInsert;

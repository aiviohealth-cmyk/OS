import {
  pgTable,
  text,
  timestamp,
  varchar,
  date,
  pgEnum,
  integer,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { contracts } from "./contracts.js";
import { leistungskomplexe } from "./leistungskomplexe.js";

export const frequencyEnum = pgEnum("frequency", [
  "daily",
  "weekly",
  "as_needed",
]);

// Contract_Leistungen: Maps Leistungskomplexe to Contracts
// Each contract can have multiple service complexities
export const contractLeistungen = pgTable("contract_leistungen", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  contractId: text("contract_id")
    .notNull()
    .references(() => contracts.id, { onDelete: "cascade" }),
  leistungskomplexId: text("leistungskomplex_id")
    .notNull()
    .references(() => leistungskomplexe.id, { onDelete: "restrict" }),
  // Frequency of service
  frequency: frequencyEnum("frequency").notNull(),
  // Units per week (for weekly frequency)
  unitsPerWeek: integer("units_per_week"),
  // Override price (in cents) - can differ from base price in catalog
  priceCents: integer("price_cents"),
  // Validity period for this assignment
  validFrom: date("valid_from").notNull(),
  validUntil: date("valid_until"),
  // Timestamps
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ContractLeistung = typeof contractLeistungen.$inferSelect;
export type NewContractLeistung = typeof contractLeistungen.$inferInsert;

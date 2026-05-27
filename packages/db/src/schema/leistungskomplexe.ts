import {
  date,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";

export const sgbTypeLkEnum = pgEnum("sgb_type_lk", [
  "XI", // Pflegeversicherung
  "V", // Krankenversicherung
]);

// fixed = flat fee per visit; per_minute = price is per-minute rate (e.g. NRW LK 31-33)
export const pricingModelEnum = pgEnum("pricing_model", ["fixed", "per_minute"]);

// Leistungskomplexe (Katalog) - Reference data, no tenant_id
// This is a shared catalog for all tenants in a Bundesland
export const leistungskomplexe = pgTable(
  "leistungskomplexe",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    bundesland: varchar("bundesland", { length: 50 }).notNull(), // NRW, HE, BY, etc.
    lkNumber: varchar("lk_number", { length: 10 }).notNull(), // e.g., "01a", "02", "04"
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    sgbType: sgbTypeLkEnum("sgb_type_lk").notNull(),
    // Pricing in cents (for consistency with Datev DTA format)
    basePriceCents: integer("base_price_cents").notNull(),
    // Time allocation in minutes
    timeMinutes: integer("time_minutes").notNull(),
    // Validity period
    validFrom: date("valid_from").notNull(),
    validUntil: date("valid_until"),
    // per_minute: basePriceCents is the per-minute rate; timeMinutes is unused (set 0)
    pricingModel: pricingModelEnum("pricing_model").notNull().default("fixed"),
    // Timestamps
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    // UNIQUE constraint: one LK per (bundesland, lk_number, valid_from)
    uniquePerValidFrom: unique().on(table.bundesland, table.lkNumber, table.validFrom),
  })
);

export type Leistungskomplex = typeof leistungskomplexe.$inferSelect;
export type NewLeistungskomplex = typeof leistungskomplexe.$inferInsert;

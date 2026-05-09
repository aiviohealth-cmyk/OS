import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { pflegevertraege } from "./pflegevertraege.js";
import { estimateItems } from "./estimate_items.js";
import { leistungskomplexe } from "./leistungskomplexe.js";
import { frequencyEnum } from "./contract_leistungen.js";
import { unitTypeEnum } from "./estimates.js";

export const pflegevertragLeistungen = pgTable("pflegevertrag_leistungen", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  pflegevertragId: text("pflegevertrag_id")
    .notNull()
    .references(() => pflegevertraege.id, { onDelete: "cascade" }),
  estimateItemId: text("estimate_item_id").references(() => estimateItems.id, {
    onDelete: "set null",
  }),
  leistungskomplexId: text("leistungskomplex_id").references(
    () => leistungskomplexe.id,
    {
      onDelete: "restrict",
    },
  ),
  description: text("description").notNull(),
  unit: unitTypeEnum("unit").notNull().default("einsatz"),
  frequency: frequencyEnum("frequency").notNull().default("weekly"),
  unitsPerPeriod: integer("units_per_period").notNull().default(1),
  priceCents: integer("price_cents").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type PflegevertragLeistung = typeof pflegevertragLeistungen.$inferSelect;
export type NewPflegevertragLeistung =
  typeof pflegevertragLeistungen.$inferInsert;

import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { estimates } from "./estimates.js";
import { leistungskomplexe } from "./leistungskomplexe.js";
import { frequencyEnum } from "./contract_leistungen.js";
import { unitTypeEnum } from "./estimates.js";

export const estimateItems = pgTable("estimate_items", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  estimateId: text("estimate_id")
    .notNull()
    .references(() => estimates.id, { onDelete: "cascade" }),
  leistungskomplexId: text("leistungskomplex_id").references(
    () => leistungskomplexe.id,
    {
      onDelete: "restrict",
    },
  ),
  description: text("description").notNull(),
  unit: unitTypeEnum("unit").notNull().default("einsatz"),
  priceCents: integer("price_cents").notNull().default(0),
  frequency: frequencyEnum("frequency").notNull().default("weekly"),
  unitsPerPeriod: integer("units_per_period").notNull().default(1),
  position: integer("position").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type EstimateItem = typeof estimateItems.$inferSelect;
export type NewEstimateItem = typeof estimateItems.$inferInsert;

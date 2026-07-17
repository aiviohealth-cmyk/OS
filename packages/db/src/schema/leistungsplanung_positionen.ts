import { integer, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { frequencyEnum } from "./contract_leistungen.js";
import { unitTypeEnum } from "./estimates.js";
import { leistungskomplexe } from "./leistungskomplexe.js";
import { leistungsplanungen } from "./leistungsplanungen.js";
import { leistungsplanungEinsaetze } from "./leistungsplanung_einsaetze.js";
import { tenants } from "./tenants.js";

export const kostentraegerEnum = pgEnum("lp_kostentraeger", [
  "sgb_xi",
  "sgb_v",
  "sgb_xii",
  "selbstzahler",
]);

export const leistungsplanungPositionen = pgTable("leistungsplanung_positionen", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  leistungsplanungId: text("leistungsplanung_id")
    .notNull()
    .references(() => leistungsplanungen.id, { onDelete: "cascade" }),
  leistungsplanungEinsatzId: text("leistungsplanung_einsatz_id").references(
    () => leistungsplanungEinsaetze.id,
    {
      onDelete: "cascade",
    }
  ),
  leistungskomplexId: text("leistungskomplex_id").references(() => leistungskomplexe.id, {
    onDelete: "restrict",
  }),
  description: text("description").notNull(),
  unit: unitTypeEnum("unit").notNull().default("einsatz"),
  frequency: frequencyEnum("frequency").notNull().default("weekly"),
  unitsPerPeriod: integer("units_per_period").notNull().default(1),
  priceCents: integer("price_cents").notNull().default(0),
  position: integer("position").notNull().default(0),
  kostentraeger: kostentraegerEnum("kostentraeger").notNull().default("sgb_xi"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type LeistungsplanungPosition = typeof leistungsplanungPositionen.$inferSelect;
export type NewLeistungsplanungPosition = typeof leistungsplanungPositionen.$inferInsert;

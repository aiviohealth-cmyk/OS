import { pgTable, text, integer, jsonb, time } from "drizzle-orm/pg-core";
import { carePlans } from "./care_plans.js";
import { leistungskomplexe } from "./leistungskomplexe.js";

// Einzelmaßnahmen (Care plan items)
export const carePlanItems = pgTable("care_plan_items", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  carePlanId: text("care_plan_id")
    .notNull()
    .references(() => carePlans.id, { onDelete: "cascade" }),
  leistungskomplexId: text("leistungskomplex_id").references(
    () => leistungskomplexe.id,
    {
      onDelete: "set null",
    },
  ),
  description: text("description").notNull(),
  frequency: jsonb("frequency").$type<Record<string, unknown>>(),
  responsibleQualification: text("responsible_qualification"),
  sortOrder: integer("sort_order").notNull(),
  notes: text("notes"),
  // Intervallplanung
  wochentage: integer("wochentage").array().default([]),
  zeitfensterVon: time("zeitfenster_von"),
  zeitfensterBis: time("zeitfenster_bis"),
  frequenzArt: text("frequenz_art").default("weekly"),
  frequenzWert: integer("frequenz_wert").default(1),
  sgbType: text("sgb_type"),
  budgetArt: text("budget_art"),
});

export type CarePlanItem = typeof carePlanItems.$inferSelect;
export type NewCarePlanItem = typeof carePlanItems.$inferInsert;

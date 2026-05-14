import { randomUUID } from "node:crypto";
import { pgTable, text, integer, timestamp } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { leistungsplanungen } from "./leistungsplanungen.js";
import { leistungskomplexe } from "./leistungskomplexe.js";
import { privatleistungen } from "./privatleistungen.js";

export const unverplanteLeistungen = pgTable("unverplante_leistungen", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => randomUUID()),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  leistungsplanungId: text("leistungsplanung_id")
    .notNull()
    .references(() => leistungsplanungen.id, { onDelete: "cascade" }),
  leistungskomplexId: text("leistungskomplex_id").references(() => leistungskomplexe.id, {
    onDelete: "restrict",
  }),
  privatleistungId: text("privatleistung_id").references(() => privatleistungen.id, {
    onDelete: "restrict",
  }),
  // 'catalog' | 'hkp_verordnung' | 'manual' | 'privat'
  sourceType: text("source_type").notNull().default("catalog"),
  sourceId: text("source_id"),
  description: text("description").notNull(),
  // 'einsatz' | 'stunde' | 'monat' | 'einheit'
  unitType: text("unit_type").notNull().default("einsatz"),
  basePriceCents: integer("base_price_cents").notNull().default(0),
  timeMinutes: integer("time_minutes"),
  // 'XI' | 'V' | 'privat'
  sgbType: text("sgb_type"),
  // 'sachleistung' | 'entlastungsbetrag' | 'behandlungspflege' | 'privat'
  budgetArt: text("budget_art"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type UnverplanteLeistung = typeof unverplanteLeistungen.$inferSelect;
export type NewUnverplanteLeistung = typeof unverplanteLeistungen.$inferInsert;

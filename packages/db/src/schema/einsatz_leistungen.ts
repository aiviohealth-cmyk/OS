import { pgTable, text, integer, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { einsaetze } from "./einsaetze.js";
import { unverplanteLeistungen } from "./unverplante_leistungen.js";

export const einsatzLeistungen = pgTable(
  "einsatz_leistungen",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    einsatzId: text("einsatz_id")
      .notNull()
      .references(() => einsaetze.id, { onDelete: "cascade" }),
    unverplanteLeistungId: text("unverplante_leistung_id")
      .notNull()
      .references(() => unverplanteLeistungen.id, { onDelete: "cascade" }),
    wochentage: integer("wochentage").array().notNull().default([]),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("einsatz_leistungen_einsatz_ul_idx").on(t.einsatzId, t.unverplanteLeistungId)]
);

export type EinsatzLeistung = typeof einsatzLeistungen.$inferSelect;
export type NewEinsatzLeistung = typeof einsatzLeistungen.$inferInsert;

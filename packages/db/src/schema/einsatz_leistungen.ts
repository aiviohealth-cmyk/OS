import { pgTable, text } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { einsaetze } from "./einsaetze.js";
import { leistungskomplexe } from "./leistungskomplexe.js";

export const einsatzLeistungen = pgTable("einsatz_leistungen", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  einsatzId: text("einsatz_id")
    .notNull()
    .references(() => einsaetze.id, { onDelete: "cascade" }),
  leistungskomplexId: text("leistungskomplex_id")
    .notNull()
    .references(() => leistungskomplexe.id, { onDelete: "restrict" }),
  wochentage: text("wochentage").notNull().default("[]"),
  intervall: text("intervall").notNull().default("daily"),
});

export const einsatzLeistungenRelations = relations(einsatzLeistungen, ({ one }) => ({
  einsatz: one(einsaetze, {
    fields: [einsatzLeistungen.einsatzId],
    references: [einsaetze.id],
  }),
  leistungskomplex: one(leistungskomplexe, {
    fields: [einsatzLeistungen.leistungskomplexId],
    references: [leistungskomplexe.id],
  }),
}));

export type EinsatzLeistung = typeof einsatzLeistungen.$inferSelect;
export type NewEinsatzLeistung = typeof einsatzLeistungen.$inferInsert;

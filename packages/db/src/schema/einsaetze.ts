import { pgTable, pgEnum, text, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { leistungsplanungen } from "./leistungsplanungen.js";
import { leistungskomplexe } from "./leistungskomplexe.js";

export const startTypEnum = pgEnum("start_typ", ["wunsch", "pflicht"]);
export const einsatzIntervallEnum = pgEnum("einsatz_intervall", ["daily", "custom"]);

export const einsaetze = pgTable("einsaetze", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  leistungsplanungId: text("leistungsplanung_id")
    .notNull()
    .references(() => leistungsplanungen.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  zeitfensterStart: text("zeitfenster_start").notNull(),
  zeitfensterEnd: text("zeitfenster_end").notNull(),
  fixeStartzeit: boolean("fixe_startzeit").notNull().default(false),
  startTyp: startTypEnum("start_typ").notNull().default("wunsch"),
  sortOrder: integer("sort_order").notNull().default(0),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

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
  intervall: einsatzIntervallEnum("intervall").notNull().default("daily"),
});

export const einsaetzeRelations = relations(einsaetze, ({ many }) => ({
  einsatzLeistungen: many(einsatzLeistungen),
}));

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

export type Einsatz = typeof einsaetze.$inferSelect;
export type NewEinsatz = typeof einsaetze.$inferInsert;
export type EinsatzLeistung = typeof einsatzLeistungen.$inferSelect;
export type NewEinsatzLeistung = typeof einsatzLeistungen.$inferInsert;

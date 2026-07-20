import { integer, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { leistungskomplexe } from "./leistungskomplexe.js";
import { tenants } from "./tenants.js";
import { leistungsplanungBlocks } from "./leistungsplanung_blocks.js";

export const wunschzeitTypEnum = pgEnum("wunschzeit_typ", ["flex", "fix"]);

export const leistungsplanungEinsaetze = pgTable("leistungsplanung_einsaetze", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  blockId: text("block_id")
    .notNull()
    .references(() => leistungsplanungBlocks.id, { onDelete: "cascade" }),
  name: text("name"),
  sgbParagraf: text("sgb_paragraf"),
  leistungskomplexId: text("leistungskomplex_id").references(() => leistungskomplexe.id, {
    onDelete: "restrict",
  }),
  wochentagBitmask: integer("wochentag_bitmask").notNull(),
  wunschzeit: text("wunschzeit"),
  wunschzeitTyp: wunschzeitTypEnum("wunschzeit_typ").notNull().default("flex"),
  reihenfolge: integer("reihenfolge").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type LeistungsplanungEinsatz = typeof leistungsplanungEinsaetze.$inferSelect;
export type NewLeistungsplanungEinsatz = typeof leistungsplanungEinsaetze.$inferInsert;

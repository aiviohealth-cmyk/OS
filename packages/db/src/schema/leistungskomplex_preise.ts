import { pgTable, text, integer, date } from "drizzle-orm/pg-core";
import { leistungskomplexe } from "./leistungskomplexe.js";

// Kostenträger-spezifische Preise für Leistungskomplexe
export const leistungskomplexPreise = pgTable("leistungskomplex_preise", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  lkId: text("lk_id")
    .notNull()
    .references(() => leistungskomplexe.id, { onDelete: "cascade" }),
  kostentraegerIk: text("kostentraeger_ik").notNull(), // IK-Nummer of the Kostenträger (AOK, DAK, TK, BKK)
  preiseCents: integer("preise_cents").notNull(), // Price in cents
  effectiveFrom: date("effective_from").notNull(),
  effectiveTo: date("effective_to"), // NULL = currently valid
});

export type LeistungskomplexPreis = typeof leistungskomplexPreise.$inferSelect;
export type NewLeistungskomplexPreis =
  typeof leistungskomplexPreise.$inferInsert;

import { pgEnum, pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";
import { leistungsplaene } from "./leistungsplaene.js";
import { leistungskomplexe } from "./leistungskomplexe.js";

export const frequenzTypEnum = pgEnum("frequenz_typ", [
  "taeglich",
  "3x_woechentlich",
  "woechentlich",
  "nach_bedarf",
]);

export const leistungsplanPositionen = pgTable("leistungsplan_positionen", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  planId: text("plan_id")
    .notNull()
    .references(() => leistungsplaene.id, { onDelete: "cascade" }),
  lkId: text("lk_id")
    .notNull()
    .references(() => leistungskomplexe.id, { onDelete: "restrict" }),
  frequenzTyp: frequenzTypEnum("frequenz_typ").notNull(),
  frequenzWert: integer("frequenz_wert").notNull().default(1),
  priceCents: integer("price_cents").notNull().default(0),
  position: integer("position").notNull().default(0),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type LeistungsplanPosition = typeof leistungsplanPositionen.$inferSelect;
export type NewLeistungsplanPosition =
  typeof leistungsplanPositionen.$inferInsert;

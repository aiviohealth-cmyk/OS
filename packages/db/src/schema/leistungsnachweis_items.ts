import { pgTable, text, timestamp, integer } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { leistungsnachweise } from "./leistungsnachweise.js";
import { pflegevertragLeistungen } from "./pflegevertrag_leistungen.js";
import { leistungskomplexe } from "./leistungskomplexe.js";

export const leistungsnachweisItems = pgTable("leistungsnachweis_items", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  leistungsnachweisId: text("leistungsnachweis_id")
    .notNull()
    .references(() => leistungsnachweise.id, { onDelete: "cascade" }),
  pflegevertragLeistungId: text("pflegevertrag_leistung_id").references(
    () => pflegevertragLeistungen.id,
    { onDelete: "set null" },
  ),
  leistungskomplexId: text("leistungskomplex_id").references(
    () => leistungskomplexe.id,
    {
      onDelete: "restrict",
    },
  ),
  description: text("description").notNull(),
  quantity: integer("quantity").notNull().default(1),
  performedAt: timestamp("performed_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type LeistungsnachweisItem = typeof leistungsnachweisItems.$inferSelect;
export type NewLeistungsnachweisItem =
  typeof leistungsnachweisItems.$inferInsert;

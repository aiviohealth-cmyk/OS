import { date, integer, pgTable, text } from "drizzle-orm/pg-core";

// Pflegebudget-Konfiguration (SGB XI Jahresbeträge pro Pflegegrad)
export const pflegebudgetConfig = pgTable("pflegebudget_config", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  pflegegrad: integer("pflegegrad").notNull(),
  budgetArt: text("budget_art").notNull(),
  betragCents: integer("betrag_cents").notNull(),
  gueltigAb: date("gueltig_ab").notNull(),
  gueltigBis: date("gueltig_bis"),
});

export type PflegebudgetConfig = typeof pflegebudgetConfig.$inferSelect;
export type NewPflegebudgetConfig = typeof pflegebudgetConfig.$inferInsert;

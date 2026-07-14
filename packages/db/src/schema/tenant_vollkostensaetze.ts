import { date, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { qualifications } from "./qualifications.js";

export const tenantVollkostensaetze = pgTable("tenant_vollkostensaetze", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  qualificationId: text("qualification_id")
    .notNull()
    .references(() => qualifications.id, { onDelete: "cascade" }),
  rateEurPerHour: integer("rate_eur_per_hour").notNull(),
  gueltigAb: date("gueltig_ab", { mode: "date" }).notNull(),
  gueltigBis: date("gueltig_bis", { mode: "date" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type TenantVollkostensatz = typeof tenantVollkostensaetze.$inferSelect;
export type NewTenantVollkostensatz = typeof tenantVollkostensaetze.$inferInsert;

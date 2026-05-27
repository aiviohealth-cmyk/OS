import { date, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { pflegeGradEnum } from "./patients.js";
import { patients } from "./patients.js";
import { tenants } from "./tenants.js";

// Pflegegrad-Verlauf (Historie der Pflegegrade mit Zeitraum)
export const pflegegradVerlauf = pgTable("pflegegrad_verlauf", {
  id: uuid("id").primaryKey().defaultRandom(),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  pflegeGrad: pflegeGradEnum("pflege_grad").notNull(),
  gueltigAb: date("gueltig_ab").notNull(),
  gueltigBis: date("gueltig_bis"), // NULL = aktueller PG (offenes Enddatum)
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PflegegradVerlauf = typeof pflegegradVerlauf.$inferSelect;
export type NewPflegegradVerlauf = typeof pflegegradVerlauf.$inferInsert;

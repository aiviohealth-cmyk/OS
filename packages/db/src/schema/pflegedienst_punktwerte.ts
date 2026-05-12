import { date, integer, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";
import { sgbTypeLkEnum } from "./leistungskomplexe.js";
import { tenants } from "./tenants.js";

export const pflegedienstPunktwerte = pgTable(
  "pflegedienst_punktwerte",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    bundesland: text("bundesland").notNull(),
    sgbTyp: sgbTypeLkEnum("sgb_typ").notNull(),
    // Punktwert in 1/10000 Cent (4 Dezimalstellen Präzision)
    // Bsp: 0.03 EUR = 300 gespeichert als 3000 (= 0.0300 EUR)
    // Bsp: 0.0352 EUR = 352
    punktwertCentX10000: integer("punktwert_cent_x10000").notNull(),
    gueltigAb: date("gueltig_ab").notNull(),
    gueltigBis: date("gueltig_bis"), // NULL = aktuell gültig
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    uniquePerPeriod: unique().on(t.tenantId, t.bundesland, t.sgbTyp, t.gueltigAb),
  })
);

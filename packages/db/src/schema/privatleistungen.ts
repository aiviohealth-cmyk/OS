import { boolean, integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const privatleistungen = pgTable("privatleistungen", {
  id: text("id").primaryKey(),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  unitType: text("unit_type").notNull().default("einsatz"), // "einsatz" | "stunde" | "km"
  basePriceCents: integer("base_price_cents").notNull().default(0),
  timeMinutes: integer("time_minutes"),
  isAktiviert: boolean("is_aktiviert").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

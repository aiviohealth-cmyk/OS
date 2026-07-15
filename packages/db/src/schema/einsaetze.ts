import { boolean, integer, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { leistungsplanungen } from "./leistungsplanungen.js";
import { tenants } from "./tenants.js";

export const einsaetze = pgTable(
  "einsaetze",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    tenantId: text("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    leistungsplanungId: text("leistungsplanung_id")
      .notNull()
      .references(() => leistungsplanungen.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    zeitfensterVon: text("zeitfenster_von").notNull(),
    zeitfensterBis: text("zeitfenster_bis").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    wunschzeit: text("wunschzeit"),
    wunschzeitTyp: text("wunschzeit_typ").default("flex"),
    kundenindividuell: boolean("kundenindividuell").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("einsaetze_lp_name_idx").on(t.leistungsplanungId, t.name)]
);

export type Einsatz = typeof einsaetze.$inferSelect;
export type NewEinsatz = typeof einsaetze.$inferInsert;

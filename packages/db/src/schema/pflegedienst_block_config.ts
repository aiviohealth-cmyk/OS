import { boolean, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const pflegedienstBlockConfig = pgTable("pflegedienst_block_config", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  zeitfensterVon: text("zeitfenster_von").notNull(),
  zeitfensterBis: text("zeitfenster_bis").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isAktiviert: boolean("is_aktiviert").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type PflegedienstBlockConfig = typeof pflegedienstBlockConfig.$inferSelect;
export type NewPflegedienstBlockConfig = typeof pflegedienstBlockConfig.$inferInsert;

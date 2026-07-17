import { boolean, integer, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { leistungsplanungen } from "./leistungsplanungen.js";
import { tenants } from "./tenants.js";

export const tageszeitEnum = pgEnum("tageszeit", ["morgen", "mittag", "abend", "nacht"]);

export const leistungsplanungBlocks = pgTable("leistungsplanung_blocks", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  leistungsplanungId: text("leistungsplanung_id")
    .notNull()
    .references(() => leistungsplanungen.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  tageszeit: tageszeitEnum("tageszeit").notNull().default("morgen"),
  zeitfensterStart: text("zeitfenster_start").notNull(),
  zeitfensterEnd: text("zeitfenster_end").notNull(),
  reihenfolge: integer("reihenfolge").notNull().default(0),
  isCustom: boolean("is_custom").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type LeistungsplanungBlock = typeof leistungsplanungBlocks.$inferSelect;
export type NewLeistungsplanungBlock = typeof leistungsplanungBlocks.$inferInsert;

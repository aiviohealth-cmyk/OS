import { pgEnum, pgTable, text, varchar, timestamp } from "drizzle-orm/pg-core";
import { bundeslandEnum } from "./qualifications.js";

export const pillColorFamilyEnum = pgEnum("pill_color_family", [
  "red",
  "blue",
  "teal",
  "gray_dark",
  "gray",
  "yellow",
  "purple",
  "neutral",
]);

export const qualifikationskatalog = pgTable("qualifikationskatalog", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  bundesland: bundeslandEnum("bundesland").notNull(),
  code: varchar("code", { length: 20 }).notNull(),
  langform: varchar("langform", { length: 255 }).notNull(),
  pillColorFamily: pillColorFamilyEnum("pill_color_family"),
  pillTextColor: varchar("pill_text_color", { length: 7 }),
  pillBgColor: varchar("pill_bg_color", { length: 7 }),
  pillBgTint: varchar("pill_bg_tint", { length: 7 }),
  sortOrder: text("sort_order"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Qualifikationskatalog = typeof qualifikationskatalog.$inferSelect;
export type NewQualifikationskatalog = typeof qualifikationskatalog.$inferInsert;

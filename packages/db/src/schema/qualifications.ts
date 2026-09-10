import { boolean, integer, pgEnum, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const bundeslandEnum = pgEnum("bundesland_type", [
  "BW",
  "BY",
  "BE",
  "BB",
  "HB",
  "HH",
  "HE",
  "MV",
  "NI",
  "NW",
  "RP",
  "SL",
  "SN",
  "ST",
  "SH",
  "TH",
]);

export const catalogQualificationCategoryEnum = pgEnum("qualification_category_type", [
  "berufsabschluss",
  "zusatzqualifikation",
  "fortbildung",
  "basiskompetenzen",
  "spezialkompetenzen",
  "impfnachweis",
  "sprachnachweis",
]);

export const qualifications = pgTable("qualifications", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  bundesland: bundeslandEnum("bundesland").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: catalogQualificationCategoryEnum("category").notNull().default("berufsabschluss"),
  recommendedVollkostensatzEurPerHour: integer("recommended_vollkostensatz_eur_per_hour"),
  shortcode: varchar("shortcode", { length: 10 }), // e.g. PPFK, PFK, PFA LG3 — Handoff display codes
  isSystem: boolean("is_system").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Qualification = typeof qualifications.$inferSelect;
export type NewQualification = typeof qualifications.$inferInsert;

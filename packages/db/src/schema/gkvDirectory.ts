import { boolean, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

// Zentrales GKV-Verzeichnis (IK-Nummern, Krankenkassen)
// Kein tenant_id, da zentraler Service für alle Mandanten
export const gkvDirectory = pgTable("gkv_directory", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  name: varchar("name", { length: 255 }).notNull(),
  shortName: varchar("short_name", { length: 100 }),
  ikNummer: varchar("ik_nummer", { length: 9 }), // 9-stellig (Institutionskennzeichen)
  type: varchar("type", { length: 50 }), // z.B. "AOK", "TK", "Barmer"
  street: varchar("street", { length: 255 }),
  postalCode: varchar("postal_code", { length: 10 }),
  city: varchar("city", { length: 100 }),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type GkvDirectory = typeof gkvDirectory.$inferSelect;
export type NewGkvDirectory = typeof gkvDirectory.$inferInsert;

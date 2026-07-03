import { boolean, customType, index, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

// Custom type for tsvector
const tsvector = customType<{ data: string }>({
  dataType() {
    return "tsvector";
  },
});

// Zentrales Ärzteregister (KBV Arztsuche) - Kein tenant_id, da mandantenübergreifend
export const doctorsDirectory = pgTable(
  "doctors_directory",
  {
    id: text("id").primaryKey().default("gen_random_uuid()"),
    lanr: varchar("lanr", { length: 9 }).unique(), // 9-stellig (Landesärztekammer-Nummer)
    bsnr: varchar("bsnr", { length: 9 }), // 9-stellig (Betriebsstätten-Nummer)
    titel: varchar("titel", { length: 50 }),
    vorname: varchar("vorname", { length: 100 }),
    nachname: varchar("nachname", { length: 100 }).notNull(),
    fachgebiet: varchar("fachgebiet", { length: 100 }),
    praxisName: varchar("praxis_name", { length: 255 }),
    street: varchar("street", { length: 255 }),
    postalCode: varchar("postal_code", { length: 10 }),
    city: varchar("city", { length: 100 }),
    phone: varchar("phone", { length: 30 }),
    bundesland: varchar("bundesland", { length: 50 }),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    searchVector: tsvector("search_vector"),
  },
  (table) => [
    // Index für PLZ-Suche
    index("doctors_directory_postal_code_idx").on(table.postalCode),
    // Index für Bundesland
    index("doctors_directory_bundesland_idx").on(table.bundesland),
    // Index für Name-Suche
    index("doctors_directory_name_idx").on(table.nachname, table.vorname),
  ]
);

export type DoctorsDirectory = typeof doctorsDirectory.$inferSelect;
export type NewDoctorsDirectory = typeof doctorsDirectory.$inferInsert;

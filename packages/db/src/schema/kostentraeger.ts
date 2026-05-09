import {
  pgTable,
  text,
  timestamp,
  boolean,
  varchar,
  pgEnum,
  jsonb,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const kostentraegerTypeEnum = pgEnum("kostentraeger_type", [
  "pflegekasse", // Pflegekasse (SGB XI)
  "krankenversicherung", // Krankenkasse (SGB V)
  "sozialhilfe", // Sozialhilfe Träger
  "privat", // Privatversicherte
]);

// Kostenträger (Pflegekassen, Krankenkassen, etc.)
export const kostentraeger = pgTable("kostentraeger", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  ikNummer: varchar("ik_nummer", { length: 9 }), // 9-stellig (Institutionskennzeichen)
  type: kostentraegerTypeEnum("type").notNull(),
  address: jsonb("address").$type<{
    street?: string;
    houseNumber?: string;
    postalCode?: string;
    city?: string;
  }>(),
  contact: jsonb("contact").$type<{
    phone?: string;
    email?: string;
    contactPerson?: string;
  }>(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Kostentraeger = typeof kostentraeger.$inferSelect;
export type NewKostentraeger = typeof kostentraeger.$inferInsert;

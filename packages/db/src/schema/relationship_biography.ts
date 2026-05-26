import { date, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { tenants } from "./tenants.js";

export const relationshipBiography = pgTable("relationship_biography", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  clientId: text("client_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  biografieText: text("biografie_text"),
  bezugspersonId: text("bezugsperson_id").references(() => staff.id, {
    onDelete: "set null",
  }),
  erstelltAm: date("erstellt_am").notNull().default("CURRENT_DATE"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export type RelationshipBiography = typeof relationshipBiography.$inferSelect;
export type NewRelationshipBiography = typeof relationshipBiography.$inferInsert;

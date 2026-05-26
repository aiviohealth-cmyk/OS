import { pgTable, text, timestamp, jsonb, uuid } from "drizzle-orm/pg-core";
import { patients } from "./patients.js";
import { staff } from "./staff.js";
import { tenants } from "./tenants.js";

export const biography = pgTable("biography", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  clientId: uuid("client_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  lebensgeschichte: text("lebensgeschichte"),
  vorlieben: jsonb("vorlieben").$type<string[]>(),
  ressourcen: text("ressourcen"),
  kommunikation: text("kommunikation"),
  sozialesNetz: text("soziales_netz"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const biographyEntry = pgTable("biography_entry", {
  id: uuid("id").primaryKey().defaultRandom(),
  biographyId: uuid("biography_id")
    .notNull()
    .references(() => biography.id, { onDelete: "cascade" }),
  feld: text("feld").notNull(),
  inhalt: text("inhalt").notNull(),
  autorTyp: text("autor_typ", { enum: ["pflegekraft", "angehoerige"] }).notNull(),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
});

export const angehoerigeAccess = pgTable("angehoerige_access", {
  id: uuid("id").primaryKey().defaultRandom(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => patients.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  consentDate: timestamp("consent_date", { withTimezone: true }).notNull(),
  consentDocumentedBy: uuid("consent_documented_by")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export type Biography = typeof biography.$inferSelect;
export type NewBiography = typeof biography.$inferInsert;

export type BiographyEntry = typeof biographyEntry.$inferSelect;
export type NewBiographyEntry = typeof biographyEntry.$inferInsert;

export type AngehoerigeAccess = typeof angehoerigeAccess.$inferSelect;
export type NewAngehoerigeAccess = typeof angehoerigeAccess.$inferInsert;

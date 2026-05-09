import {
  pgEnum,
  pgTable,
  text,
  timestamp,
  date,
  integer,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { patients } from "./patients.js";
import { users } from "./users.js";

export const leistungsplanStatusEnum = pgEnum("leistungsplan_status", [
  "entwurf",
  "freigegeben",
  "archiviert",
]);

export const leistungsplaene = pgTable("leistungsplaene", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  patientId: text("patient_id")
    .notNull()
    .references(() => patients.id, { onDelete: "restrict" }),
  status: leistungsplanStatusEnum("status").notNull().default("entwurf"),
  version: integer("version").notNull().default(1),
  gueltigAb: date("gueltig_ab").notNull(),
  gueltigBis: date("gueltig_bis"),
  pflegegradStufe: integer("pflegegrad_stufe").notNull(),
  createdByUserId: text("created_by_user_id").references(() => users.id, {
    onDelete: "set null",
  }),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Leistungsplan = typeof leistungsplaene.$inferSelect;
export type NewLeistungsplan = typeof leistungsplaene.$inferInsert;

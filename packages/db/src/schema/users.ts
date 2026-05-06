import { pgTable, text, timestamp, boolean, varchar, pgEnum, integer } from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";

export const userRoleEnum = pgEnum("user_role", [
  "admin", // Geschäftsführung
  "coordinator", // Pflegedienstleitung / Einsatzplanung
  "caregiver", // Pflegekraft (Mobile App)
  "billing", // Abrechnung
  "readonly", // Lesezugriff
]);

// Users (Mitarbeitende)
export const users = pgTable("users", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  email: varchar("email", { length: 255 }).unique(),
  employeeNumber: integer("employee_number"),
  passwordHash: text("password_hash").notNull(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  role: userRoleEnum("role").notNull().default("caregiver"),
  active: boolean("active").notNull().default(true),
  inviteToken: text("invite_token"),
  inviteTokenExpiresAt: timestamp("invite_token_expires_at", { withTimezone: true }),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

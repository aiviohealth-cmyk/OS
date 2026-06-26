import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { subTenants } from "./sub_tenants.js";
import { tenants } from "./tenants.js";

export const userRoleEnum = pgEnum("user_role", [
  "admin", // Geschäftsführung
  "coordinator", // Pflegedienstleitung / Einsatzplanung
  "caregiver", // Pflegekraft (Mobile App)
  "billing", // Abrechnung
  "readonly", // Lesezugriff
  "pflegehilfe", // Pflegehilfe (neu für RBAC)
  "super_admin", // Orai-interne Admins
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
  roles: userRoleEnum("roles").array().notNull().default([]),
  active: boolean("active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  consentGivenAt: timestamp("consent_given_at", { withTimezone: true }),
  screenshotOptIn: boolean("screenshot_opt_in").notNull().default(false),
  subTenantId: text("sub_tenant_id").references(() => subTenants.id, {
    onDelete: "set null",
  }),
  settings: jsonb("settings")
    .$type<{
      language?: string;
      notifications?: {
        email?: boolean;
        push?: boolean;
        sms?: boolean;
      };
      [key: string]: unknown;
    }>()
    .default({}),
  resetTokenHash: text("reset_token_hash"),
  resetTokenExpiry: timestamp("reset_token_expiry", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

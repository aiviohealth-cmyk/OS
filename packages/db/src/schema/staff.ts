import {
  pgTable,
  text,
  timestamp,
  boolean,
  varchar,
  pgEnum,
  date,
  jsonb,
  numeric,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const employmentTypeEnum = pgEnum("employment_type", [
  "vollzeit", // Full-time
  "teilzeit", // Part-time
  "minijob", // Mini-job (450€)
  "freelance", // Freelance / Honorarkraft
]);

export const staffStatusEnum = pgEnum("staff_status", [
  "active",
  "inactive",
  "on_leave",
]);

// Staff / Mitarbeitende (Pflegekräfte, Koordinatoren, etc.)
export const staff = pgTable("staff", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }), // Optional: link to user account
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  dateOfBirth: date("date_of_birth"),
  gender: varchar("gender", { length: 10 }), // 'male', 'female', 'other'
  phone: varchar("phone", { length: 20 }),
  email: varchar("email", { length: 255 }),
  street: varchar("street", { length: 255 }),
  houseNumber: varchar("house_number", { length: 20 }),
  postalCode: varchar("postal_code", { length: 10 }),
  city: varchar("city", { length: 100 }),
  // Qualifications (array of strings: e.g., ['Pflegefachkraft', 'HK', 'Hauswirtschaft'])
  qualifications: text("qualifications").array().default([]),
  // Employment details
  employmentType: employmentTypeEnum("employment_type")
    .notNull()
    .default("teilzeit"),
  weeklyHours: numeric("weekly_hours", { precision: 4, scale: 1 }), // e.g. 20.5
  startDate: date("start_date"),
  endDate: date("end_date"),
  // Availability (JSONB: day-of-week -> array of time slots)
  availability: jsonb("availability").$type<{
    mon?: Array<{ start: string; end: string }>;
    tue?: Array<{ start: string; end: string }>;
    wed?: Array<{ start: string; end: string }>;
    thu?: Array<{ start: string; end: string }>;
    fri?: Array<{ start: string; end: string }>;
    sat?: Array<{ start: string; end: string }>;
    sun?: Array<{ start: string; end: string }>;
  }>(),
  status: staffStatusEnum("status").notNull().default("active"),
  // Hashed PIN for Self-Service portal re-authentication (bcrypt, nullable)
  selfServicePinHash: text("self_service_pin_hash"),
  // Soft delete
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Staff = typeof staff.$inferSelect;
export type NewStaff = typeof staff.$inferInsert;

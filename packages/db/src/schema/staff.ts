import {
  date,
  doublePrecision,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { users } from "./users.js";
import { salutationTypeEnum } from "./patients.js";

export const employmentTypeEnum = pgEnum("employment_type", [
  "vollzeit", // Full-time
  "teilzeit", // Part-time
  "minijob", // Mini-job (450€)
  "freelance", // Freelance / Honorarkraft
]);

export const staffStatusEnum = pgEnum("staff_status", ["active", "inactive", "on_leave"]);

export const taxClassEnum = pgEnum("tax_class_type", ["1", "2", "3", "4", "5", "6"]);

export const religiousAffiliationEnum = pgEnum("religious_affiliation_type", [
  "none",
  "roman_catholic",
  "protestant",
  "jewish",
  "islamic",
  "free_church",
  "other",
]);

export const primaryQualificationEnum = pgEnum("primary_qualification_type", [
  "pflegefachkraft",
  "pflegehilfskraft",
  "pflegeassistent",
  "auszubildende",
  "honorarkraft",
  "sonstige",
]);

export const driverLicenseClassEnum = pgEnum("driver_license_class_type", [
  "none",
  "b",
  "be",
  "c1",
  "c1e",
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
  // Initials/short code for display (2-3 characters, fallback: first name + last name initials)
  handzeichen: varchar("handzeichen", { length: 3 }),
  // Qualifications (array of NRW codes: e.g., ['PPFK', 'PFK', 'PFA LG3', 'MFA LG3', 'PH LG1-2', 'PA', 'PK', 'HWK', 'BK', 'AUS', 'FSJ-BJD'])
  qualifications: text("qualifications").array().default([]),
  // Employment details
  employmentType: employmentTypeEnum("employment_type").notNull().default("teilzeit"),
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
  // Primary qualification (SGB XI LK-Abrechnung)
  primaryQualification: primaryQualificationEnum("primary_qualification")
    .notNull()
    .default("pflegehilfskraft"),
  // Driver license class (Touren-Optimierung)
  driverLicenseClass: driverLicenseClassEnum("driver_license_class").notNull().default("none"),
  // Home coordinates for routing (nullable)
  homeLatitude: doublePrecision("home_latitude"),
  homeLongitude: doublePrecision("home_longitude"),
  // Language skills (e.g. ["de", "tr", "ru"])
  languages: text("languages").array().default([]),
  // Self-service PIN hash (Dienstplanung self-service module)
  selfServicePinHash: text("self_service_pin_hash"),
  // Person data (Personaldaten)
  salutation: salutationTypeEnum("salutation").default("keine_angabe"),
  mobilePhone: varchar("mobile_phone", { length: 20 }),
  handzeichen: varchar("handzeichen", { length: 3 }), // 2-3 character sign, fallback to initials
  emergencyContact: jsonb("emergency_contact").$type<{
    name?: string;
    relationship?: string;
    phone?: string;
  }>(),
  // Payroll / Lohnbuchhaltung
  taxId: varchar("tax_id", { length: 20 }), // Steuer-ID
  socialSecurityNumber: varchar("social_security_number", { length: 30 }), // Sozialversicherungsnummer
  taxClass: text("tax_class").$type<"1" | "2" | "3" | "4" | "5" | "6">(), // Steuerklasse
  religiousAffiliation: text("religious_affiliation").$type<
    "none" | "roman_catholic" | "protestant" | "jewish" | "islamic" | "free_church" | "other"
  >(),
  healthInsurance: varchar("health_insurance", { length: 100 }), // Krankenkasse
  iban: varchar("iban", { length: 34 }),
  bic: varchar("bic", { length: 11 }),
  grossSalaryCents: integer("gross_salary_cents"), // Bruttogehalt in Cent
  // Vollkostensatz (full cost rate for billing)
  hourlyRate: numeric("hourly_rate", { precision: 10, scale: 4 }), // e.g. 45.5000 EUR/h
  costCenter: varchar("cost_center", { length: 50 }), // Kostenstelle
  // Soft delete
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Staff = typeof staff.$inferSelect;
export type NewStaff = typeof staff.$inferInsert;

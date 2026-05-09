import {
  pgTable,
  text,
  timestamp,
  varchar,
  pgEnum,
  integer,
  boolean,
  time,
  date,
} from "drizzle-orm/pg-core";
import { tenants } from "./tenants.js";
import { staff } from "./staff.js";
<<<<<<< HEAD
import { tours } from "./tours.js";
=======
>>>>>>> develop

export const shiftTypeEnum = pgEnum("shift_type", [
  "morning",
  "afternoon",
  "evening",
  "night",
  "on_call",
  "custom",
]);

export const shiftStatusEnum = pgEnum("shift_status", [
  "draft",
  "published",
  "confirmed",
  "cancelled",
]);

export const availabilityTypeEnum = pgEnum("availability_type", [
  "available",
  "unavailable",
  "vacation",
  "sick",
  "training",
  "requested_off",
]);

export const shifts = pgTable("shifts", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "restrict" }),
<<<<<<< HEAD
  templateId: text("template_id").references(() => shiftTemplates.id, { onDelete: "set null" }),
  tourId: text("tour_id").references(() => tours.id, { onDelete: "set null" }),
=======
  templateId: text("template_id"),
>>>>>>> develop
  shiftDate: date("shift_date").notNull(),
  shiftType: shiftTypeEnum("shift_type").notNull(),
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
  status: shiftStatusEnum("status").notNull().default("draft"),
  notes: text("notes"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shiftTemplates = pgTable("shift_templates", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 100 }).notNull(),
  shiftType: shiftTypeEnum("shift_type").notNull(),
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
  requiredQualifications: text("required_qualifications").array().default([]),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const availability = pgTable("availability", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  staffId: text("staff_id")
    .notNull()
    .references(() => staff.id, { onDelete: "cascade" }),
  availabilityDate: date("availability_date").notNull(),
  availabilityType: availabilityTypeEnum("availability_type").notNull(),
  startTime: time("start_time"),
  endTime: time("end_time"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const qualificationConstraints = pgTable("qualification_constraints", {
  id: text("id").primaryKey().default("gen_random_uuid()"),
  tenantId: text("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  shiftType: shiftTypeEnum("shift_type").notNull(),
  requiredQualification: varchar("required_qualification", { length: 100 }).notNull(),
  minCount: integer("min_count").notNull().default(1),
  maxCount: integer("max_count"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Shift = typeof shifts.$inferSelect;
export type NewShift = typeof shifts.$inferInsert;
export type ShiftTemplate = typeof shiftTemplates.$inferSelect;
export type NewShiftTemplate = typeof shiftTemplates.$inferInsert;
export type Availability = typeof availability.$inferSelect;
export type NewAvailability = typeof availability.$inferInsert;
export type QualificationConstraint = typeof qualificationConstraints.$inferSelect;
export type NewQualificationConstraint = typeof qualificationConstraints.$inferInsert;
